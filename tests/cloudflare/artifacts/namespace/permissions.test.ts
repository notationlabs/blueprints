import { afterAll, beforeAll, expect, test } from "vitest";
import { Artifacts } from "../../../../blueprints/cloudflare/artifacts.ts";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import { workTree } from "../git.ts";
import {
  account,
  accountId,
  artifacts,
  expectError,
  failure,
  newRepository,
  reserveNamespace,
  settle,
  uniqueName,
  until,
} from "../helpers.ts";

const tokens = new Tokens();
const created: string[] = [];
let read: Artifacts;
let write: Artifacts;
let none: Artifacts;

// Creates an account token with only the named permission group, and returns
// a client that uses it. The token expires after an hour if the test run
// cannot delete it.
async function client(group: string, allowedPath: string) {
  const groups = await tokens.listPermissionGroups(account);
  const found = groups.find((g) => g.name === group);
  if (!found) throw new Error(`no permission group ${group}`);
  const token = await tokens.createAccountToken({
    ...account,
    name: uniqueName("token"),
    expires_on: new Date(Date.now() + 3_600_000)
      .toISOString()
      .replace(/\.\d+Z$/, "Z"),
    policies: [
      {
        effect: "allow",
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
        permission_groups: [{ id: found.id }],
      },
    ],
  });
  created.push(token.id);
  // A new token is refused for some seconds, also for calls that it allows.
  await until(
    () =>
      fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}${allowedPath}`,
        { headers: { Authorization: `Bearer ${token.value}` } },
      ),
    (response) => response.ok,
  );
  return new Artifacts({ token: token.value });
}

beforeAll(async () => {
  read = await client("Artifacts Read", "/artifacts/namespaces");
  write = await client("Artifacts Write", "/artifacts/namespaces");
  // A token needs at least one permission. This one is for another product,
  // so that the test can tell when the token is valid.
  none = await client("Workers R2 Storage Read", "/r2/buckets");
}, 600_000);

afterAll(async () => {
  const deleted = await Promise.all(
    created.map((token_id) =>
      settle(tokens.deleteAccountToken({ ...account, token_id })),
    ),
  );
  expect(deleted.filter((r) => !r.ok)).toEqual([]);
});

type Repository = { account_id: string; namespace: string; name: string };

const reads = (
  client: Artifacts,
  at: Repository,
  commit: string,
  blob: string,
) => [
  () => client.listNamespaces(account),
  () => client.getNamespace(at),
  () => client.listRepositories(at),
  () => client.getRepository(at),
  () => client.listRefs(at),
  () => client.listCommits(at),
  () => client.listTree(at),
  () => client.getCommit({ ...at, hash: commit }),
  () => client.getTree({ ...at, hash: commit }),
  () => client.getBlob({ ...at, hash: blob }),
  () => client.getFile({ ...at, ref: "main", path: "a.txt" }),
  () => client.getRawFile({ ...at, ref: "main", path: "a.txt" }),
  () => client.listTokens(at),
];

// The creates come first and the deletes last, so that a client with the
// permission can run them in order.
const writes = (
  client: Artifacts,
  at: Repository,
  commit: string,
  token: string,
  empty: string,
) => [
  () => client.createRepository({ ...at, name: "new" }),
  () => client.forkRepository({ ...at, source_name: at.name, name: "fork" }),
  () =>
    client.importRepository({
      ...at,
      name: "import",
      url: "https://github.com/octocat/Hello-World",
      depth: 1,
    }),
  () =>
    client.shallowForkRepository({
      ...at,
      name: "new",
      source: { namespace: at.namespace, name: at.name },
      commit,
    }),
  () => client.createToken({ ...at, repo: at.name }),
  () => client.deleteToken({ ...at, id: token }),
  () => client.deleteRepository(at),
  () => client.createNamespace({ ...account, namespace: empty }),
  () => client.deleteNamespace({ ...account, namespace: empty }),
];

async function fixture() {
  const { at, created } = await newRepository();
  const git = await workTree();
  const commit = await git.commit("first", { "a.txt": "a" });
  const push = await git.remote(created.token, "push", created.remote, "main");
  expect(push.ok).toBe(true);
  const [token] = (await artifacts.listTokens(at)).result;
  return {
    at,
    commit,
    blob: await git.git("rev-parse", "HEAD:a.txt"),
    token: token!.id,
    empty: reserveNamespace().namespace,
  };
}

async function denied(requests: (() => Promise<unknown>)[]) {
  for (const request of requests) {
    expectError(await failure(request()), CloudflarePermissionError, {
      code: "10000",
      status: 401,
      message: "Authentication error",
    });
  }
}

test("a token with Artifacts Read can read and is refused every write, also for missing resources", async () => {
  const f = await fixture();
  for (const request of reads(read, f.at, f.commit, f.blob)) await request();
  await denied(writes(read, f.at, f.commit, f.token, f.empty));
  const missing = { ...reserveNamespace(), name: "missing" };
  await denied(writes(read, missing, f.commit, f.token, missing.namespace));
  const { result } = await artifacts.listRepositories(f.at);
  expect(result.map((r) => r.name)).toEqual([f.at.name]);
  expect((await artifacts.listTokens(f.at)).result).toHaveLength(1);
  for (const namespace of [f.empty, missing.namespace]) {
    const read = await settle(
      artifacts.getNamespace({ ...account, namespace }),
    );
    expect(read.ok).toBe(false);
  }
});

test("a token with Artifacts Write can read and write", async () => {
  const f = await fixture();
  for (const request of reads(write, f.at, f.commit, f.blob)) await request();
  for (const request of writes(write, f.at, f.commit, f.token, f.empty)) {
    await request();
  }
  const { result } = await artifacts.listRepositories(f.at);
  expect(result.map((r) => r.name).sort()).toEqual(["fork", "import", "new"]);
});

test("a token without an Artifacts permission is refused every call", async () => {
  const f = await fixture();
  const missing = { ...reserveNamespace(), name: "missing" };
  for (const at of [f.at, missing]) {
    await denied(reads(none, at, f.commit, f.blob));
    await denied(writes(none, at, f.commit, f.token, f.empty));
  }
});
