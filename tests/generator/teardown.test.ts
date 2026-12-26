import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, onTestFinished, test } from "vitest";
import { type Api, Waiting } from "../../cli/lib/teardown/api.ts";
import {
  type Fields,
  type Line,
  recorder,
} from "../../cli/lib/teardown/recorder.mts";
import {
  type Batch,
  elapsedMs,
  readLeft,
  recorderConfig,
} from "../../cli/lib/teardown/records.ts";
import {
  fromBlueprint,
  removedWithParent,
  resources,
} from "../../cli/lib/teardown/resources.ts";
import { tearDown } from "../../cli/lib/teardown/teardown.ts";
import {
  testCache,
  fakeIdentity,
  NOT_OFFLINE,
  project,
  SECRET,
} from "./project.ts";

const { resources: kinds } = resources();
const config = recorderConfig("unused");
expect(config.clients).not.toEqual([]);
const CLOUDFLARE = "https://api.cloudflare.com/client/v4";

const batch = (changes: Partial<Batch> = {}): Batch => ({
  id: "00000000-0000-4000-8000-000000000000",
  lock: "lock",
  pid: 1,
  started: 0,
  cwd: "/",
  accounts: { aws: "key", cloudflare: "key" },
  recording: true,
  finished: false,
  ...changes,
});

/** Records calls that get the given answers. */
function recording() {
  const lines: Line[] = [];
  let time = 0;
  const { send, fetch } = recorder(
    config,
    (line) => lines.push(line),
    () => ++time,
  );
  const aws = async (call: string, input: object, answer: object | Error) => {
    const [serviceId, command] = call.split(".") as [string, string];
    const name = command + "Command";
    const client = { config: { serviceId, region: async () => "eu-west-2" } };
    const request = new { [name]: class {} }[name]!();
    await send(async () => {
      if (answer instanceof Error) throw answer;
      return answer;
    })
      .call(client, Object.assign(request, { input }))
      .catch(() => {});
  };
  const cloudflare = async (
    call: string,
    body?: unknown,
    result: unknown = {},
    status = 200,
  ) => {
    const [method, target] = call.split(" ") as [string, string];
    const answer = async () => {
      if (status === 0) throw new TypeError("fetch failed");
      return Response.json({ success: status < 300, result }, { status });
    };
    const response = await fetch(answer)(CLOUDFLARE + target, {
      method,
      headers: { authorization: `Bearer ${SECRET}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch(() => undefined);
    // The test still reads the whole answer.
    if (response) expect(await response.json()).toMatchObject({ result });
  };
  const left = () =>
    readLeft(batch(), kinds, lines).left.map(({ resource, fields }) => ({
      resource,
      fields,
    }));
  return { lines, aws, cloudflare, left };
}

const refusal = (name: string, status: number, attempts = 1) =>
  Object.assign(new Error(name), {
    name,
    $metadata: { httpStatusCode: status, attempts },
  });

test("a resource is left until a call removes it", async () => {
  const { aws, cloudflare, left } = recording();
  const QueueUrl = "https://sqs/1/bp-q";
  await aws("SQS.CreateQueue", { QueueName: "bp-q" }, { QueueUrl });
  await cloudflare("POST /accounts/a/r2/buckets", { name: "bp-b" });
  expect(left()).toEqual([
    { resource: "aws/sqs/queue", fields: { QueueName: "bp-q", QueueUrl } },
    {
      resource: "cloudflare/r2/bucket",
      fields: { account_id: "a", name: "bp-b" },
    },
  ]);
  await aws("SQS.DeleteQueue", { QueueUrl }, refusal("Throttled", 400));
  await cloudflare("DELETE /accounts/a/r2/buckets/bp-b");
  expect(left()).toHaveLength(1);
  await aws("SQS.DeleteQueue", { QueueUrl }, {});
  expect(left()).toEqual([]);
  // A name can be used again after its removal.
  await aws("SQS.CreateQueue", { QueueName: "bp-q" }, { QueueUrl });
  expect(left()).toHaveLength(1);
});

test("a batch call records each resource, and a resource of another kind with the same name stays", async () => {
  const { aws, cloudflare, left } = recording();
  await cloudflare(
    "POST /accounts/a/secrets_store/stores/s/secrets",
    [
      { name: "bp_1", value: SECRET },
      { name: "bp_2", value: SECRET },
    ],
    [{ id: "1" }, { id: "2" }],
  );
  await cloudflare("DELETE /accounts/a/secrets_store/stores/s/secrets/1");
  await aws("IAM.CreateRole", { RoleName: "bp-x" }, {});
  await aws("Lambda.CreateFunction", { FunctionName: "bp-x" }, {});
  await aws("IAM.DeleteRole", { RoleName: "bp-x" }, {});
  await aws(
    "Lambda.PublishLayerVersion",
    { LayerName: "bp-x" },
    {
      Version: 1,
    },
  );
  await aws("Lambda.DeleteFunction", { FunctionName: "bp-x" }, {});
  expect(left().map(({ fields }) => fields)).toEqual([
    { account_id: "a", store_id: "s", id: "2" },
    { LayerName: "bp-x", VersionNumber: "1" },
  ]);
});

test("a refused call leaves nothing, and one without an answer may have made something", async () => {
  const { aws, cloudflare, left, lines } = recording();
  await aws("SQS.CreateQueue", { QueueName: "bp-1" }, refusal("Denied", 403));
  await cloudflare("POST /accounts/a/r2/buckets", { name: "bp-2" }, null, 409);
  await aws(
    "SQS.CreateQueue",
    { QueueName: "bp-0" },
    refusal("Throttling", 400, 3),
  );
  expect(left()).toEqual([]);
  // The first attempt of the SDK may have made it.
  await aws(
    "SQS.CreateQueue",
    { QueueName: "bp-6" },
    refusal("Exists", 400, 2),
  );
  await aws("SQS.CreateQueue", { QueueName: "bp-3" }, new Error("socket"));
  await cloudflare("POST /accounts/a/r2/buckets", { name: "bp-4" }, null, 500);
  await cloudflare("POST /accounts/a/r2/buckets", { name: "bp-5" }, null, 0);
  expect(left().map(({ fields }) => fields)).toEqual([
    { QueueName: "bp-6" },
    { QueueName: "bp-3" },
    { account_id: "a", name: "bp-4" },
    { account_id: "a", name: "bp-5" },
  ]);
  // The record is written before the call is sent.
  expect(lines.at(-1)).toMatchObject({ type: "sent" });
});

test("a record has no secrets, and names the calls that no teardown knows", async () => {
  const { aws, cloudflare, lines } = recording();
  await cloudflare(
    "POST /accounts/a/tokens",
    { name: "bp-t", note: SECRET },
    {
      id: "t1",
      value: SECRET,
    },
  );
  await aws("SSO.GetRoleCredentials", { accessToken: SECRET }, { SECRET });
  await aws("IAM.CreateAccessKey", { UserName: "u" }, { SECRET });
  await cloudflare("POST /accounts/0a1b/widgets", { SECRET }, { SECRET });
  await cloudflare("GET /accounts/a/tokens", undefined, { SECRET });
  expect(JSON.stringify(lines)).not.toContain(SECRET);
  expect(readLeft(batch(), kinds, lines).unknown).toEqual([
    "iam.CreateAccessKey",
    "POST /accounts/*/widgets",
  ]);
});

const deadPid = spawnSync(process.execPath, ["-e", ""]).pid;

/** Tears down the recorded resources, with a provider that gives `answer`. */
async function teardown(
  lines: Line[],
  answer: (call: string, input: any) => unknown,
  changes: Partial<Batch> = {},
) {
  const dir = fs.mkdtempSync("/tmp/teardown-");
  const before = process.env.XDG_CACHE_HOME;
  process.env.XDG_CACHE_HOME = dir;
  onTestFinished(() => {
    if (before === undefined) delete process.env.XDG_CACHE_HOME;
    else process.env.XDG_CACHE_HOME = before;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const own = batch(changes);
  const records = path.join(dir, "notation-blueprints/teardown", own.id);
  fs.mkdirSync(records, { recursive: true });
  lines = [{ type: "process", pid: deadPid, started: 0 }, ...lines];
  fs.writeFileSync(
    path.join(records, "1.jsonl"),
    // The process stopped while it wrote the last line.
    lines.map((line) => JSON.stringify(line)).join("\n") + '\n{"type":"sen',
  );
  const calls: string[] = [];
  const run = async (call: string, input: any) => {
    calls.push(call);
    const result = answer(call, input);
    if (result instanceof Error) throw result;
    return result;
  };
  const api: Api = {
    aws: (service, command, input) => run(`${service}.${command}`, input),
    cloudflare: (call, request) => run(call, request),
  };
  let time = 1000;
  const left = () =>
    tearDown(own, {
      kinds,
      api: () => api,
      account: async () => "key",
      wait: async (ms) => (time += ms),
      now: () => time,
    });
  return { left, calls };
}

test("a teardown removes the newest first, waits for the provider, and keeps roles for last", async () => {
  const { aws, lines } = recording();
  await aws("IAM.CreateRole", { RoleName: "bp-r" }, {});
  await aws("CloudFront.CreatePublicKey", {}, { PublicKey: { Id: "K" } });
  await aws("CloudFront.CreateDistribution", {}, { Distribution: { Id: "D" } });
  const distribution = { Enabled: true, polls: 0 };
  const { left, calls } = await teardown(lines, (call, input) => {
    if (call === "cloudfront.GetDistribution")
      return {
        ETag: "1",
        Distribution: {
          Status: ++distribution.polls > 2 ? "Deployed" : "InProgress",
          DistributionConfig: { Enabled: distribution.Enabled },
        },
      };
    if (call === "cloudfront.UpdateDistribution")
      distribution.Enabled = input.DistributionConfig.Enabled;
    if (call === "cloudfront.GetPublicKey") return { ETag: "E" };
    if (call === "cloudfront.DeletePublicKey")
      expect(input).toEqual({ Id: "K", IfMatch: "E" });
    return {};
  });
  expect(await left()).toEqual([]);
  expect(calls.filter((call) => /Delete|Update/.test(call))).toEqual([
    "cloudfront.UpdateDistribution",
    "cloudfront.DeletePublicKey",
    "cloudfront.DeleteDistribution",
    "iam.DeleteRole",
  ]);
  // What it removed is recorded, so another teardown has nothing to do.
  const { length } = calls;
  expect(await left()).toEqual([]);
  expect(calls).toHaveLength(length);
});

test("a teardown removes what a call without an answer made only if the test chose its name", async () => {
  const { cloudflare, aws, lines } = recording();
  await aws("SQS.CreateQueue", { QueueName: "bp-q" }, new Error("socket"));
  await cloudflare("POST /accounts/a/storage/kv/namespaces", {}, null, 0);
  const answer = () => ({ QueueUrl: "u" });
  const crashed = await teardown(lines, answer);
  expect(await crashed.left()).toEqual([
    expect.stringContaining("namespaces got no answer at 1970-01-01"),
  ]);
  expect(crashed.calls).toEqual(["sqs.GetQueueUrl", "sqs.DeleteQueue"]);
  // Tests that finished dealt with it themselves.
  const finished = await teardown(lines, answer, { finished: true });
  expect(await finished.left()).toEqual([]);
});

test("a teardown never removes what a test wrote over, also when the test made something in it", async () => {
  const { cloudflare, lines } = recording();
  await cloudflare(
    "POST /accounts/a/workers/scripts/production/deployments",
    {},
    {
      id: "d",
    },
  );
  await cloudflare("PUT /accounts/a/workers/scripts/production", {});
  await cloudflare(
    "PUT /accounts/a/builds/repos/connections",
    {},
    {
      repo_connection_uuid: "shared",
    },
  );
  await cloudflare(
    "PUT /accounts/a/workers/domains",
    { hostname: "www.example.com" },
    { id: "www" },
  );
  await cloudflare(
    "PUT /accounts/a/workers/domains",
    { hostname: "bp-1.example.com" },
    { id: "own" },
  );
  const removed: Fields[] = [];
  const { left } = await teardown(lines, (_, request) => {
    removed.push(request.path);
    return {};
  });
  expect(await left()).toHaveLength(3);
  // The blueprint can name the ID differently.
  expect(removed.map((path) => Object.values(path))).toEqual([
    expect.arrayContaining(["own"]),
  ]);
});

test("a teardown removes a CloudFront function with its current ETag, then the store that it refers to", async () => {
  const { aws, lines } = recording();
  const KeyValueStore = { Name: "bp-s", Id: "I", ARN: "arn/I" };
  await aws(
    "CloudFront.CreateKeyValueStore",
    { Name: "bp-s" },
    { KeyValueStore },
  );
  await aws("CloudFront.CreateFunction", { Name: "bp-f" }, {});
  let attached = true;
  const { left, calls } = await teardown(lines, (call, input) => {
    if (call === "cloudfront.DescribeFunction") return { ETag: "F" };
    if (call === "cloudfront.DescribeKeyValueStore")
      return { ETag: "S", KeyValueStore };
    if (call === "cloudfront.DeleteFunction") {
      expect(input).toEqual({ Name: "bp-f", IfMatch: "F" });
      attached = false;
    }
    if (call === "cloudfront.DeleteKeyValueStore") {
      expect(input).toEqual({ Name: "bp-s", IfMatch: "S" });
      if (attached) return refusal("CannotDeleteEntityWhileInUse", 409);
    }
    return {};
  });
  expect(await left()).toEqual([]);
  expect(calls.filter((call) => call.includes("Delete"))).toEqual([
    "cloudfront.DeleteFunction",
    "cloudfront.DeleteKeyValueStore",
  ]);
});

test.each([
  ["another store took its name", { Name: "bp-s", Id: "J", ARN: "arn/J" }],
  ["the answer has no ARN", { Name: "bp-s" }],
])(
  "a teardown keeps a store when %s, though the ETag fits",
  async (_, current) => {
    const { aws, lines } = recording();
    await aws(
      "CloudFront.CreateKeyValueStore",
      { Name: "bp-s" },
      { ETag: "S", KeyValueStore: { Name: "bp-s", Id: "I", ARN: "arn/I" } },
    );
    const { left, calls } = await teardown(lines, () => ({
      ETag: "S",
      KeyValueStore: current,
    }));
    expect(await left()).toEqual([
      expect.stringMatching(/DescribeKeyValueStore gave ARN .*, not arn\/I/),
    ]);
    expect(new Set(calls)).toEqual(
      new Set(["cloudfront.DescribeKeyValueStore"]),
    );
  },
);

test("a teardown reports a batch that recorded nothing, since its recorder didn't load", async () => {
  const { left } = await teardown([], () => ({}));
  const dir = path.join(process.env.XDG_CACHE_HOME!, "notation-blueprints");
  for (const file of fs.globSync(dir + "/teardown/*/*.jsonl")) fs.rmSync(file);
  expect(await left()).toEqual([
    expect.stringContaining("no test process recorded its calls"),
  ]);
});

test("a teardown removes the certificate of a tenant, also when it has to wait for it", async () => {
  const { aws, lines } = recording();
  await aws(
    "CloudFront.CreateDistributionTenant",
    {},
    {
      DistributionTenant: { Id: "T" },
    },
  );
  let tenant = true;
  let refusals = 2;
  const { left, calls } = await teardown(lines, (call) => {
    if (call === "acm.DeleteCertificate")
      return refusals-- > 0 ? refusal("ResourceInUseException", 400) : {};
    if (!tenant) return refusal("EntityNotFound", 404);
    if (call === "cloudfront.DeleteDistributionTenant") tenant = false;
    return {
      ManagedCertificateDetails: { CertificateArn: "arn" },
      DistributionTenant: { Enabled: false },
    };
  });
  expect(await left()).toEqual([]);
  expect(calls.filter((call) => call.includes("Delete"))).toEqual([
    "cloudfront.DeleteDistributionTenant",
    ...Array(3).fill("acm.DeleteCertificate"),
  ]);
});

test("a teardown reports what it can't remove, and touches neither other accounts nor what existed before", async () => {
  const { aws, cloudflare, lines } = recording();
  await aws("SQS.CreateQueue", { QueueName: "bp-q" }, { QueueUrl: "u" });
  await cloudflare("PUT /accounts/a/workers/scripts/production", {});
  await aws("IAM.CreateAccessKey", {}, {});
  const refused = await teardown(lines, () => refusal("AccessDenied", 403));
  expect(await refused.left()).toEqual([
    expect.stringContaining("iam.CreateAccessKey"),
    expect.stringContaining("production: PUT"),
    "aws/sqs/queue QueueUrl u, QueueName bp-q in eu-west-2: AccessDenied",
  ]);
  expect(new Set(refused.calls)).toEqual(new Set(["sqs.DeleteQueue"]));

  const other = await teardown(lines, () => ({}), {
    accounts: { aws: "another" },
  });
  expect(await other.left()).toHaveLength(3);
  expect(other.calls).toEqual([]);

  // Such as of an account that doesn't exist.
  const { left: unrouted } = await teardown(lines.slice(0, 2), () =>
    Object.assign(new Error("Could not route"), { status: 404, code: "7003" }),
  );
  expect(await unrouted()).toHaveLength(1);

  const gone = await teardown(lines.slice(0, 2), () =>
    refusal("QueueDoesNotExist", 400),
  );
  expect(await gone.left()).toEqual([]);
});

test("every blueprint whose resource can be deleted has a teardown, or goes with its parent", () => {
  const without = [...kinds.values()]
    .filter(({ remove, deletes }) => !remove && Object.keys(deletes).length)
    .map(({ id }) => id);
  expect(without.sort()).toEqual([...removedWithParent].sort());
  for (const { id, identity, creates } of kinds.values())
    for (const [call, fields] of Object.entries(creates))
      expect(fields, `${id} ${call}`).toHaveProperty([identity.at(-1)!]);
});

test("the settings of an R2 bucket go with the bucket", async () => {
  const { cloudflare, left } = recording();
  await cloudflare("POST /accounts/a/r2/buckets", { name: "bp-b" });
  for (const [setting, body] of [
    ["lifecycle", { rules: [] }],
    ["domains/managed", { enabled: true }],
    ["sippy", {}],
  ] as const)
    await cloudflare(`PUT /accounts/a/r2/buckets/bp-b/${setting}`, body);
  expect(left().map(({ resource }) => resource)).toEqual([
    "cloudflare/r2/bucket",
  ]);
});

test("a batch of DNS records leaves the ones that it created", async () => {
  const { cloudflare, left } = recording();
  const batch = "POST /zones/z/dns_records/batch";
  await cloudflare(batch, {}, { posts: null, deletes: [{ id: "old" }] });
  expect(left()).toEqual([]);
  await cloudflare(batch, {}, { posts: [{ id: "one" }, { id: "two" }] });
  await cloudflare("DELETE /zones/z/dns_records/one");
  expect(left().map(({ fields }) => fields)).toEqual([
    expect.objectContaining({ zone_id: "z", id: "two" }),
  ]);
});

test("a removal sends the constants of its call, and a header isn't what names a resource", async () => {
  const PATH = "/accounts/{account_id}/things/{thing_name}/setting";
  const sends = [
    { path: "account_id", in: "path", field: "account_id" },
    { path: "thing_name", in: "path", field: "thing_name" },
    { path: "x-region", in: "header", field: "region" },
  ];
  const kind = fromBlueprint("cloudflare", "things", {
    id: "cloudflare/things/setting",
    identity: { fields: ["account_id", "thing_name", "region"] },
    operations: [
      { name: "create", steps: [{ oneOfCalls: [`PUT ${PATH}`] }] },
      { name: "delete", steps: [{ oneOfCalls: [`DELETE ${PATH}`] }] },
    ],
    calls: [
      { name: `PUT ${PATH}`, sends, returns: [] },
      {
        name: `DELETE ${PATH}`,
        sends: [...sends, { path: "type", in: "query", const: "thing" }],
        returns: [],
      },
    ],
  })!;
  expect(kind.identity.at(-1)).toBe("thing_name");
  const requests: unknown[] = [];
  await kind.remove!({ account_id: "a", thing_name: "bp-t" }, {
    cloudflare: async (name: string, request: object) =>
      requests.push([name, request]),
  } as never);
  expect(requests).toEqual([
    [
      `DELETE ${PATH}`,
      {
        path: { account_id: "a", thing_name: "bp-t" },
        query: { type: "thing" },
      },
    ],
  ]);
});

test("no two kinds of resources claim the same call", () => {
  for (const key of ["creates", "deletes"] as const) {
    // Cloudflare's docs and the blueprints can name a parameter differently.
    const calls = [...kinds.values()].flatMap((kind) =>
      Object.keys(kind[key]).map((call) => call.replace(/\{\w+\}/g, "{}")),
    );
    expect(calls.filter((call, i) => calls.indexOf(call) !== i)).toEqual([]);
  }
});

test("the AWS calls in the tests that make a resource have a teardown or are known", () => {
  const known = new Set(
    [...config.known, ...Object.keys(config.creates)].map((call) =>
      call.slice(call.indexOf(".") + 1),
    ),
  );
  const unknown = fs
    .globSync("tests/aws/**/*.ts")
    .flatMap((file) =>
      [
        ...fs
          .readFileSync(file, "utf8")
          .matchAll(
            /\b(?:sdk|acm|ec2|ecr|iam|kms|s3|waf|aws|client)\.((?:create|import|publish|register|request|run)[A-Z]\w+)\(|new ((?:Create|Import|Publish|Register|Request|Run)[A-Z]\w+)Command\(/g,
          ),
      ].map(([, method, command]) =>
        (command ?? method!).replace(/^./, (c) => c.toUpperCase()),
      ),
    )
    .filter((call) => !known.has(call));
  expect([...new Set(unknown)]).toEqual([]);
});

test("ps prints how long a process has run", () => {
  expect(elapsedMs("   05:07\n")).toBe(307_000);
  expect(elapsedMs("2-01:00:01")).toBe((2 * 86_400 + 3601) * 1000);
  expect(new Waiting("x")).toBeInstanceOf(Error);
});

const FILE = "tests/cloudflare/kv/crash.test.ts";

/** A repo with a test that makes a namespace and doesn't finish. */
async function crashing() {
  const copy = project();
  const cache = await testCache();
  fakeIdentity(copy);
  const namespaces = new Map<string, string>();
  const state = { refuse: false, removed: [] as string[] };
  const requests: string[] = [];
  const server = http.createServer(async (request, response) => {
    requests.push(`${request.method} ${request.url}`);
    let text = "";
    for await (const chunk of request) text += chunk;
    const id = request.url!.split("/").at(-1)!;
    let result: object | null = null;
    let status = 200;
    if (request.method === "POST") {
      result = { id: `id-${namespaces.size}` };
      namespaces.set(`id-${namespaces.size}`, JSON.parse(text).title);
    } else if (state.refuse) status = 403;
    else if (namespaces.delete(id)) state.removed.push(id);
    else status = 404;
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify({ success: status === 200, result }));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  onTestFinished(() => void server.close());
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  copy.useProvider(origin);
  fs.mkdirSync(path.dirname(copy.at(FILE)), { recursive: true });
  fs.writeFileSync(
    copy.at(FILE),
    `import fs from "node:fs";
import { test } from "vitest";
test("crash", async () => {
  await fetch("${origin}/client/v4/accounts/account-one/storage/kv/namespaces", {
    method: "POST",
    headers: { authorization: "Bearer ${SECRET}" },
    body: JSON.stringify({ title: "bp-crash" }),
  });
  fs.writeFileSync(process.env.FAKE_PROVIDER + ".made", "");
  if (process.env.HANG) await new Promise((done) => setTimeout(done, 60_000));
});
`,
  );
  const env = {
    ...cache.env,
    CLOUDFLARE_API_TOKEN: SECRET,
  };
  const records = () =>
    copy.files(copy.at("tmp/cache/notation-blueprints/teardown"));
  /** Starts a batch, and kills the processes of `kill` once it has a resource. */
  const crash = async (kill: "tests" | "all") => {
    const made = copy.at("provider.json.made");
    fs.rmSync(made, { force: true });
    const batch = copy.command(["test", "--run", `crash-${kill}`, FILE], {
      ...env,
      HANG: "1",
    });
    await expect
      .poll(() => fs.existsSync(made), { timeout: 30_000 })
      .toBe(true);
    const texts = records().map((file) => fs.readFileSync(file, "utf8"));
    expect(texts.join()).not.toContain(SECRET);
    // pok runs on Bun, whose file system calls differ in places.
    const settings = texts.find((text) => text.includes('"clients"'))!;
    expect(JSON.parse(settings).clients.toSorted()).toEqual(
      config.clients.toSorted(),
    );
    const pids = texts
      .flatMap((text) => text.split("\n"))
      .filter((line) => /"pid"/.test(line))
      .map((line) => JSON.parse(line) as { type?: string; pid: number })
      .filter(({ type }) => kill === "all" || type === "process")
      .map(({ pid }) => pid);
    expect(pids.length).toBeGreaterThan(1);
    for (const pid of pids)
      try {
        process.kill(pid, "SIGKILL");
      } catch {}
    return batch;
  };
  const released = () =>
    cache.paths().filter((p) => p === "/v1/lock/release").length;
  return {
    ...copy,
    state,
    requests,
    namespaces,
    records,
    crash,
    env,
    released,
  };
}

test("when only the tests crash, the batch removes what they left and releases its lock", async () => {
  const { crash, namespaces, state, records, released, locks } =
    await crashing();
  const { passes, output } = await crash("tests");
  expect(passes, output).toBe(false);
  expect(output).toContain("Removed cloudflare/kv/namespace id id-0");
  expect([...namespaces.keys()]).toEqual([]);
  expect(state.removed).toEqual(["id-0"]);
  expect(records()).toEqual([]);
  expect(released()).toBe(1);
  expect(locks()).toEqual([]);
});

test("after a whole batch is killed, pok teardown removes what it left and releases its locks", async () => {
  const { crash, command, state, env, records, released, locks } =
    await crashing();
  await crash("all");
  expect(locks()).toEqual(["notation-blueprints-live.lock"]);
  expect(released()).toBe(0);

  state.refuse = true;
  const refused = await command(["teardown"], env);
  expect(refused, refused.output).toMatchObject({ passes: false });
  expect(refused.output).toMatch(/namespace id id-0: .*403/);
  expect(released()).toBe(0);
  expect(locks()).toEqual(["notation-blueprints-live.lock.interrupted"]);

  state.refuse = false;
  const done = await command(["teardown"], env);
  expect(done, done.output).toMatchObject({ passes: true });
  expect(state.removed).toEqual(["id-0"]);
  expect(released()).toBe(1);
  expect(locks()).toEqual([]);
  expect(records()).toEqual([]);
}, 120_000);

test("the next batch cleans up after a killed one before it runs, and doesn't run if it can't", async () => {
  const { crash, command, state, env, namespaces, released, locks, records } =
    await crashing();
  await crash("all");
  state.refuse = true;
  const run = () => command(["test", "--run", "next", FILE, "--queue"], env);
  const refused = await run();
  expect(refused, refused.output).toMatchObject({ passes: false });
  expect(refused.output).toContain("pok teardown --forget");
  expect(namespaces.size).toBe(1);
  expect(released()).toBe(0);

  state.refuse = false;
  const next = await run();
  expect(next, next.output).toMatchObject({ passes: true });
  // The second one is of a test without cleanup, in a batch that finished.
  expect(state.removed).toHaveLength(2);
  expect([...namespaces.keys()]).toEqual([]);
  expect(released()).toBe(1);
  expect(locks()).toEqual([]);
  expect(records()).toEqual([]);
}, 120_000);

test("without the preload that blocks the network, pok stops before it calls anything", async () => {
  const { crash, command, env, requests, records, released, locks } =
    await crashing();
  await crash("all");
  const before = { requests: [...requests], records: records() };
  for (const args of [["teardown"], ["test", "--run", "next", FILE]]) {
    const stopped = await command(args, { ...env, BUN_OPTIONS: "" });
    expect(stopped, stopped.output).toMatchObject({ passes: false });
    expect(stopped.output).toContain(NOT_OFFLINE);
  }
  expect({ requests, records: records() }).toEqual(before);
  expect(released()).toBe(0);
  expect(locks()).toEqual(["notation-blueprints-live.lock"]);
});

test("a copy of the repo names no real host of Cloudflare", () => {
  const { at, files } = project();
  const naming = ["cli", "blueprints"]
    .flatMap((dir) => files(at(dir)))
    .filter((file) => /\.m?ts$/.test(file))
    .filter((file) =>
      /https:\/\/(api|registry)\.cloudflare\.com/.test(
        fs.readFileSync(file, "utf8"),
      ),
    );
  expect(naming).toEqual([]);
});
