import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { LIFETIME_MS } from "../../evidence-cache/shared/protocol.ts";
import {
  OPTIONAL_CREDENTIALS,
  TARGET_VARIABLES,
  targetKey,
} from "../../cli/lib/files/account.ts";
import { inputReader } from "../../cli/lib/files/fingerprints.ts";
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
    /** The machine that has the lock, if any. */
    holder: undefined as object | undefined,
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
    const { holder } = state;
    const answers: Record<string, object> = {
      "/v1/lookup": state.answer,
      "/v1/lock/acquire": holder
        ? { acquired: false, holder }
        : { acquired: true },
      "/v1/lock/renew": { held: true },
      "/v1/lock/release": { held: true },
    };
    response.end(JSON.stringify(answers[request.url!] ?? {}));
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
    paths: () => state.requests.map(({ path }) => path),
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
    `import { accountKey } from "../files/account.ts";
export const confirmedAccount = async () =>
  process.env.OFFLINE ? undefined : process.env.CLOUDFLARE_ACCOUNT_ID;
export const lockedAccount = async (provider) =>
  accountKey(provider, process.env.CLOUDFLARE_ACCOUNT_ID);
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
  const { run, state, recorded, unsent, paths } = await setup();
  const down = { BLUEPRINTS_EVIDENCE_URL: "http://127.0.0.1:1" };
  // The lock can't be taken either, which a person has to allow.
  const refused = await run("one", down);
  expect(refused).toMatchObject({ passes: false, events: [] });
  expect(refused.output).toContain("Can't reach the lock");
  const bypass = "--without-shared-lock";
  const first = await run("one", { ...down, FAIL: "1" }, bypass);
  expect(first).toMatchObject({ passes: false, events: ["request"] });
  const second = await run("one", down, bypass);
  expect(second, second.output).toMatchObject({
    passes: true,
    events: ["request"],
  });
  expect(second.output).toContain("Can't read the shared evidence cache");
  // The run's own evidence still counts, and a batch without tests to run needs
  // no lock.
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
  expect(paths()).toEqual(["/v1/lock/acquire", "/v1/lock/release"]);
  state.requests = [];
  expect(unsent()).toBe(0);
  // A replay makes no calls at all.
  await run("one", {}, "--replay");
  expect(state.requests).toEqual([]);
}, 180_000);

test("a batch runs only with the shared lock, and looks again for evidence once it has it", async () => {
  const { run, state, command, env, paths, saved } = await setup();
  await run("one");
  expect(paths()).toEqual([
    "/v1/lookup",
    "/v1/lock/acquire",
    "/v1/lookup",
    "/v1/record",
    "/v1/lock/release",
  ]);
  const before = saved("one");

  state.holder = {
    id: "6f1c2b1e-3f0f-4d39-9a3e-0f5f3b0a7c11",
    name: "other-machine",
    held: 60_000,
    silent: 0,
  };
  const refused = await run("one", {}, "--force");
  expect(refused).toMatchObject({ passes: false, events: [] });
  expect(refused.output).toContain("other-machine has been running live tests");
  // The run can still be used.
  expect(saved("one")).toEqual(before);
  // The lock also covers batches without a named run.
  expect(await command(["test", FILE], env)).toMatchObject({
    passes: false,
    events: [],
  });

  setTimeout(() => {
    state.holder = undefined;
    const tests = [{ name: "shared", verifiedAt: "2026-12-01" }];
    const age = { judged: 0, observed: 0 };
    state.answer = { passes: { [FILE]: { age, tests } }, failures: {} };
  }, 8000);
  const queued = await run("two", {}, "--queue");
  expect(queued, queued.output).toMatchObject({ passes: true, events: [] });
  expect(queued.output).toContain("Waiting, as other-machine");
}, 180_000);

test("a shared pass doesn't replace a newer local failure", () => {
  const now = Date.now();
  const inputs = new Map([
    [
      FILE,
      { fingerprint: "1", flags: {}, files: {}, clients: {}, providers: [] },
    ],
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

test("a file that calls both providers depends on both accounts", () => {
  const read = inputReader();
  const providers = (file: string) => read(file).providers;
  expect(providers("tests/cloudflare/r2/bucket/sippy.test.ts")).toEqual([
    "aws",
    "cloudflare",
  ]);
  expect(
    providers("tests/aws/cloudfront/distribution/aliases.test.ts"),
  ).toEqual(["aws", "cloudflare"]);
  expect(providers("tests/aws/sqs/queue/tags.test.ts")).toEqual(["aws"]);
  expect(providers("tests/generator/runs.test.ts")).toEqual([]);

  const saved = process.env.AWS_REGION;
  onTestFinished(() => {
    if (saved === undefined) delete process.env.AWS_REGION;
    else process.env.AWS_REGION = saved;
  });
  const keys = () => [
    targetKey([["cloudflare", "a"]]),
    targetKey([
      ["aws", "b"],
      ["cloudflare", "a"],
    ]),
  ];
  process.env.AWS_REGION = "one";
  const before = keys();
  process.env.AWS_REGION = "two";
  expect(keys()[0]).toBe(before[0]);
  expect(keys()[1]).not.toBe(before[1]);
});
