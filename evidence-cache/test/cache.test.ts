import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import type { Inputs } from "../../cli/lib/files/fingerprints.ts";
import { outbox, type Unsent } from "../../cli/lib/files/outbox.ts";
import { sharedEvidence } from "../../cli/lib/files/shared-evidence.ts";
import { LIFETIME_MS, type Result } from "../shared/protocol.ts";

// The Worker is the one that `notation compile` built, so run that first. The
// extra Durable Object method runs the alarm, which RPC can't call.
const TOKEN = "token";
const WRAPPER = `import api, { EvidenceStore as Store } from "./index.mjs";
export class EvidenceStore extends Store {
  async sweep() {
    await this.alarm();
    const count = (table) => this.ctx.storage.sql.exec("SELECT count(*) AS n FROM " + table).one().n;
    return { passes: count("passes"), failures: count("failures") };
  }
}
export default {
  async fetch(request, env) {
    const scope = new URL(request.url).searchParams.get("sweep");
    return scope ? Response.json(await env.STORE.getByName(scope).sweep()) : api.fetch(request, env);
  },
};`;

const MINUTE = 60_000;
const A = "tests/aws/sqs/queue/a.test.ts";
const KV = "tests/cloudflare/kv/b.test.ts";
const sha = (digit: string) => digit.repeat(64);

let worker: Miniflare;
let url: string;
let scope: string;
let scopes = 0;
const directories: string[] = [];

beforeAll(async () => {
  const built = path.resolve(import.meta.dirname, "../dist/runtime/api");
  const storage = fs.mkdtempSync(path.join(os.tmpdir(), "evidence-"));
  directories.push(storage);
  worker = new Miniflare({
    ...convertV4MiniflareOptions({
      modules: [
        { type: "ESModule", path: "wrapper.mjs", contents: WRAPPER },
        {
          type: "ESModule",
          path: "index.mjs",
          contents: fs.readFileSync(path.join(built, "index.mjs"), "utf8"),
        },
      ],
      compatibilityDate: "2026-10-12",
      compatibilityFlags: ["nodejs_compat"],
      bindings: { TOKEN },
      durableObjects: {
        STORE: { className: "EvidenceStore", useSQLite: true },
      },
    }),
    resourcePersistencePath: storage,
  });
  url = (await worker.ready).origin;
});
afterAll(async () => {
  await worker?.dispose();
  for (const dir of directories) fs.rmSync(dir, { recursive: true });
});
beforeEach(() => {
  scope = (++scopes).toString(16).padStart(64, "0");
});

const post = (route: string, body: unknown, token = TOKEN) =>
  fetch(url + route, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

const pass = (age: number, change = {}): Result => ({
  status: "passed",
  path: A,
  fingerprint: sha("a"),
  age: { judged: age, observed: age },
  tests: [{ name: "a", verifiedAt: "2026-12-01" }],
  ...change,
});
const fail = (judged: number, observed = judged): Result => ({
  status: "failed",
  path: A,
  age: { judged, observed },
});
async function record(...results: Result[]) {
  const response = await post("/v1/record", { scope, results });
  expect(response.status, await response.text()).toBe(200);
}
async function lookup(fingerprint = sha("a"), of = scope) {
  const response = await post("/v1/lookup", {
    scope: of,
    files: [{ path: A, fingerprint }],
  });
  return (await response.json()) as {
    passes: Record<string, unknown>;
    failures: Record<string, unknown>;
  };
}
const reusable = async (fingerprint?: string, of?: string) =>
  A in (await lookup(fingerprint, of)).passes;

test("a pass is found only with its account, region and fingerprint", async () => {
  await record(pass(MINUTE));
  expect(await reusable()).toBe(true);
  expect(await reusable(sha("b"))).toBe(false);
  expect(await reusable(sha("a"), sha("f"))).toBe(false);
});

test("the newest result counts, in whatever order the results arrive", async () => {
  await record(pass(10 * MINUTE), pass(10 * MINUTE, { fingerprint: sha("b") }));
  await record(fail(5 * MINUTE));
  expect(await reusable()).toBe(false);
  expect(await reusable(sha("b"))).toBe(false);
  // A machine that was offline sends an older pass, and an older failure.
  await record(pass(7 * MINUTE));
  expect(await reusable()).toBe(false);
  await record(pass(MINUTE));
  await record(fail(3 * MINUTE));
  expect(await reusable()).toBe(true);
  // A pass that judged an observation from before the failure.
  await record(
    pass(0, {
      fingerprint: sha("c"),
      age: { judged: 0, observed: 8 * MINUTE },
    }),
  );
  expect(await reusable(sha("c"))).toBe(false);
});

test("an assertion that is fixed passes with the observation that it failed on", async () => {
  await record(fail(MINUTE, 9 * MINUTE));
  await record(pass(0, { age: { judged: 0, observed: 9 * MINUTE } }));
  expect(await reusable()).toBe(true);
});

test("old passes expire and are deleted", async () => {
  await record(pass(LIFETIME_MS));
  expect(await reusable()).toBe(false);
  await record(pass(LIFETIME_MS - 1500), {
    ...fail(LIFETIME_MS),
    path: "tests/aws/sqs/queue/old.test.ts",
  });
  expect(await reusable()).toBe(true);
  await new Promise((done) => setTimeout(done, 1600));
  expect(await reusable()).toBe(false);
  await record({ ...fail(MINUTE), path: KV });
  const left = await fetch(`${url}/?sweep=${scope}`);
  expect(await left.json()).toEqual({ passes: 0, failures: 1 });
});

test("requests need the token, and extra fields are refused", async () => {
  const body = { scope, results: [pass(0)] };
  expect((await post("/v1/record", body, "wrong")).status).toBe(401);
  expect((await fetch(url + "/v1/lookup", { method: "POST" })).status).toBe(
    401,
  );
  for (const results of [
    [{ ...pass(0), response: "a provider's answer" }],
    [{ ...fail(0), error: "a provider's answer" }],
    [pass(0, { path: "tests/generator/a.test.ts" })],
    [],
  ])
    expect((await post("/v1/record", { scope, results })).status).toBe(400);
  expect((await post("/v1/other", body)).status).toBe(404);
  expect(await reusable()).toBe(false);
});

/** A machine with an outbox of its own, connected to the Worker. */
function machine(account: () => string | undefined = () => scope) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "outbox-"));
  directories.push(dir);
  const warnings: string[] = [];
  const unsent = outbox(dir);
  const connect = (to = url) =>
    sharedEvidence((message) => warnings.push(message), {
      url: to,
      token: TOKEN,
      account: async () => account(),
      unsent,
    })!;
  return { connect, unsent, warnings };
}
const inputs = new Map<string, Inputs>([
  [KV, { fingerprint: sha("a"), flags: {}, files: {}, clients: {} }],
]);
const result = (status: "passed" | "failed"): Unsent => {
  const times = { judged: Date.now(), observed: Date.now() };
  return status === "failed"
    ? { status, path: KV, times }
    : {
        status,
        path: KV,
        times,
        fingerprint: sha("a"),
        tests: [{ name: "b", verifiedAt: "2026-12-01" }],
      };
};

test("a failure on one machine cancels the pass on another, also when it was offline", async () => {
  const [one, two] = [machine(), machine()];
  const first = one.connect();
  expect((await first.find(inputs)).passes.size).toBe(0);
  await first.record([result("passed")]);
  const second = two.connect();
  expect((await second.find(inputs)).passes.has(KV)).toBe(true);

  const offline = two.connect("http://127.0.0.1:1");
  await offline.find(inputs);
  await offline.record([result("failed")]);
  expect(two.unsent.list()).toHaveLength(1);
  await two.connect().find(inputs);
  expect(two.unsent.list()).toHaveLength(0);
  const found = await one.connect().find(inputs);
  expect(found.passes.size).toBe(0);
  expect(found.failures.has(KV)).toBe(true);
});

test("a pass isn't shared when the credentials changed to another account", async () => {
  let current: string | undefined = scope;
  const other = sha("e");
  const one = machine(() => current);
  const cache = one.connect();
  await cache.find(inputs);
  current = other;
  await cache.record([result("passed")]);
  for (const account of [scope, other]) {
    current = account;
    expect((await one.connect().find(inputs)).passes.size).toBe(0);
  }
  current = undefined;
  await one.connect().find(inputs);
  expect(one.warnings.at(-1)).toContain("Can't confirm the cloudflare account");
});
