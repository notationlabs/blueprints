import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { LIFETIME_MS } from "../../evidence-cache/shared/protocol.ts";
import {
  OPTIONAL_CREDENTIALS,
  TARGET_VARIABLES,
} from "../../cli/lib/files/account.ts";
import { adopt, type Found } from "../../cli/lib/files/shared-evidence.ts";
import { partition, type Run } from "../../cli/lib/files/runs.ts";
import { project, SECRET } from "./project.ts";

const FILE = "tests/cloudflare/kv/shared.test.ts";
const TOKEN = "cache-token-of-the-test";
const DAY_MS = 86_400_000;

type Body = { scope: string; results?: any[]; files?: any[] };

/** A cache that answers lookups with `answer` and keeps what it is sent. */
async function cache() {
  const state = {
    requests: [] as { path: string; token?: string; body: Body }[],
    answer: { passes: {}, failures: {} } as object,
    status: 200,
  };
  const server = http.createServer(async (request, response) => {
    let text = "";
    for await (const chunk of request) text += chunk;
    state.requests.push({
      path: request.url!,
      token: request.headers.authorization,
      body: JSON.parse(text),
    });
    response.writeHead(state.status, { "content-type": "application/json" });
    const found = request.url === "/v1/lookup" ? state.answer : {};
    response.end(JSON.stringify(found));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  onTestFinished(() => void server.close());
  const sent = (path: string) =>
    state.requests.filter((r) => r.path === path).map(({ body }) => body);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    state,
    recorded: () => sent("/v1/record"),
    lookups: () => sent("/v1/lookup"),
    env: { BLUEPRINTS_EVIDENCE_URL: url, BLUEPRINTS_EVIDENCE_TOKEN: TOKEN },
  };
}

/** A repo with a provider test that fails when the environment has FAIL. */
async function setup() {
  const copy = project();
  const server = await cache();
  fs.mkdirSync(path.dirname(copy.at(FILE)), { recursive: true });
  fs.writeFileSync(
    copy.at(FILE),
    `import fs from "node:fs";
import { expect, test } from "vitest";
test("shared", () => {
  fs.appendFileSync(process.env.FAKE_PROVIDER + ".log", "request\\n");
  expect(process.env.FAIL, "${SECRET}").toBeUndefined();
});
`,
  );
  // Stands for the calls that ask the provider for the account.
  fs.writeFileSync(
    copy.at("cli/lib/providers/identity.ts"),
    `import { targetKey } from "../files/account.ts";
export const sharedAccount = async (provider) =>
  process.env.OFFLINE ? undefined : targetKey(provider, [process.env.CLOUDFLARE_ACCOUNT_ID]);
`,
  );
  const run = (name: string, env = {}, ...args: string[]) =>
    copy.command(["test", "--run", name, FILE, ...args], {
      ...server.env,
      ...env,
    });
  const saved = (name: string): Run =>
    JSON.parse(fs.readFileSync(path.join(copy.runs, name + ".json"), "utf8"));
  const unsent = () =>
    copy.files(copy.at("tmp/cache")).filter((file) => file.endsWith(".json"))
      .length;
  return { ...copy, ...server, run, saved, unsent };
}

test("a pass is shared without secrets, and another run reuses it until it is cancelled", async () => {
  const { run, saved, state, recorded, lookups } = await setup();
  const first = await run("one");
  expect(first, first.output).toMatchObject({
    passes: true,
    events: ["request"],
  });
  const [{ results, scope }] = recorded() as [Required<Body>];
  expect(results).toEqual([
    {
      status: "passed",
      path: FILE,
      fingerprint: saved("one").fingerprints![FILE],
      age: { judged: expect.any(Number), observed: expect.any(Number) },
      tests: [{ name: "shared", verifiedAt: expect.any(String) }],
    },
  ]);
  expect(state.requests.every((r) => r.token === `Bearer ${TOKEN}`)).toBe(true);

  const tests = [{ name: "shared", verifiedAt: "2026-11-30" }];
  const age = { judged: DAY_MS, observed: DAY_MS };
  state.answer = { passes: { [FILE]: { age, tests } }, failures: {} };
  const planned = await run("two", {}, "--plan");
  expect(planned, planned.output).toMatchObject({ passes: true, events: [] });
  expect(planned.output).toContain("1 of the reused files passed in another");
  const reused = await run("two", {}, "--evidence");
  expect(reused, reused.output).toMatchObject({ passes: true, events: [] });
  expect(reused.output).toContain('"verifiedAt": "2026-11-30"');
  expect(saved("two")).toMatchObject({
    status: "passed",
    passed: [{ path: FILE, ...tests[0] }],
  });

  // The next batch of the run also asks for failures of what it has.
  state.answer = {
    passes: {},
    failures: { [FILE]: { judged: DAY_MS / 2, observed: DAY_MS / 2 } },
  };
  const again = await run("two");
  expect(again, again.output).toMatchObject({
    passes: true,
    events: ["request"],
  });
  expect(again.output).toContain("it failed in another run on");

  // A pass that is newer than the failure stays.
  expect(await run("two")).toMatchObject({ passes: true, events: [] });

  await run("two", { CLOUDFLARE_ACCOUNT_ID: "account-two" });
  expect(lookups().at(-1)!.scope).not.toBe(scope);

  // The text of a failed assertion can have a provider's answer.
  const failed = await run("two", { FAIL: "1" }, "--force");
  expect(failed.passes).toBe(false);
  expect(failed.output).toContain(SECRET);
  expect(recorded().at(-1)!.results).toEqual([
    { status: "failed", path: FILE, age: expect.any(Object) },
  ]);
  const sent = JSON.stringify(state.requests.map(({ body }) => body));
  expect(sent).not.toContain(SECRET);
  expect(sent).not.toContain("account-");
}, 180_000);

test("tests run while the cache can't be reached, and a later batch sends their results", async () => {
  const { run, state, recorded, unsent } = await setup();
  const down = { BLUEPRINTS_EVIDENCE_URL: "http://127.0.0.1:1" };
  const first = await run("one", { ...down, FAIL: "1" });
  expect(first).toMatchObject({ passes: false, events: ["request"] });
  const second = await run("one", down);
  expect(second, second.output).toMatchObject({
    passes: true,
    events: ["request"],
  });
  expect(second.output).toContain("Can't read the shared evidence cache");
  // The run's own evidence still counts.
  expect(await run("one", down)).toMatchObject({ passes: true, events: [] });
  expect(unsent()).toBe(2);

  // Results that can't be sent yet mean that the cache isn't trusted.
  state.status = 500;
  expect(await run("one")).toMatchObject({ passes: true });
  expect(unsent()).toBe(2);
  state.status = 200;
  state.requests = [];
  expect(await run("one")).toMatchObject({ passes: true, events: [] });
  expect(
    recorded()
      .flatMap(({ results }) => results!.map(({ status }) => status))
      .sort(),
  ).toEqual(["failed", "passed"]);
  expect(unsent()).toBe(0);

  // Without a confirmed account, the cache isn't used for its tests.
  state.requests = [];
  const offline = await run("one", { OFFLINE: "1" }, "--force");
  expect(offline).toMatchObject({ passes: true, events: ["request"] });
  expect(state.requests).toEqual([]);
  expect(unsent()).toBe(0);
  // A replay makes no calls at all.
  await run("one", {}, "--replay");
  expect(state.requests).toEqual([]);
}, 180_000);

test("a shared pass doesn't replace a newer local failure", () => {
  const now = Date.now();
  const inputs = new Map([
    [FILE, { fingerprint: "1", flags: {}, files: {}, clients: {} }],
  ]);
  const at = (time: number) => ({ judged: time, observed: time });
  const run: Run = {
    status: "failed",
    pid: 1,
    failed: [FILE],
    passed: [],
    results: { [FILE]: { status: "failed", ...at(now - 1000) } },
  };
  const reused = (run: Run | undefined, time: number) => {
    const found: Found = {
      passes: new Map([
        [
          FILE,
          { times: at(time), tests: [{ name: "a", verifiedAt: "2026-12-01" }] },
        ],
      ]),
      failures: new Map(),
    };
    const next = adopt(run, inputs, found);
    return {
      files: partition(next, new Map([[FILE, "1"]])).reused,
      failed: next?.failed,
    };
  };
  expect(reused(run, now - 5000)).toEqual({ files: [], failed: [FILE] });
  expect(reused(run, now)).toEqual({ files: [FILE], failed: [] });
  expect(reused(undefined, now - LIFETIME_MS).files).toEqual([]);
});

test("the account key has every variable that the provider tests read", () => {
  const read = ["tests/aws", "tests/cloudflare"].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .flatMap((file) =>
        [
          ...fs
            .readFileSync(path.join(dir, file), "utf8")
            .matchAll(/process\.env\.(\w+)/g),
        ].map(([, name]) => name!),
      ),
  );
  const known = [
    ...TARGET_VARIABLES,
    ...OPTIONAL_CREDENTIALS,
    "AWS_REGION",
    "CLOUDFLARE_API_TOKEN",
  ];
  expect([...new Set(read)].filter((name) => !known.includes(name))).toEqual(
    [],
  );
});
