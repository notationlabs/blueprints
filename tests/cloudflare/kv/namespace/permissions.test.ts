import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareError,
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { KV } from "../../../../blueprints/cloudflare/kv.ts";
import {
  accountId,
  expectError,
  failure,
  kv,
  made,
  makeNamespace,
  removeNamespaces,
  title,
} from "./helpers.ts";

const tokensApi = `https://api.cloudflare.com/client/v4/accounts/${accountId}/tokens`;
// Every token that this file creates has a name with this prefix.
const tokenPrefix = "bp-kv-perm-";
const createdTokenIds: string[] = [];

async function tokensCall(method: string, path: string, body?: unknown) {
  const response = await fetch(`${tokensApi}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return (await response.json()) as {
    success: boolean;
    errors: unknown[];
    result: any;
  };
}

async function tokensWithPrefix(): Promise<{ id: string; name: string }[]> {
  const list = await tokensCall("GET", "?per_page=50");
  if (!list.success) throw new Error(JSON.stringify(list.errors));
  return list.result.filter((t: { name: string }) =>
    t.name.startsWith(tokenPrefix),
  );
}

let groupIds: Map<string, string>;

// Creates an account token that holds only the named permission group, on
// this account only, and expires in one hour. Returns the token's secret.
async function createToken(label: string, group: string): Promise<string> {
  const id = groupIds.get(group);
  if (!id) throw new Error(`no permission group named ${group}`);
  const expires = new Date(Date.now() + 3600_000)
    .toISOString()
    .replace(/\.\d+Z$/, "Z");
  const res = await tokensCall("POST", "", {
    name: `${tokenPrefix}${label}-${randomBytes(4).toString("hex")}`,
    expires_on: expires,
    policies: [
      {
        effect: "allow",
        resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
        permission_groups: [{ id }],
      },
    ],
  });
  if (!res.success) {
    throw new Error(`token create failed: ${JSON.stringify(res.errors)}`);
  }
  createdTokenIds.push(res.result.id);
  return res.result.value;
}

// A new token is refused for some seconds after it is created. This calls
// `works` every 2 s until it returns true, for up to 2 minutes.
async function waitUntilValid(works: () => Promise<boolean>): Promise<void> {
  const start = Date.now();
  while (!(await works())) {
    if (Date.now() - start > 120_000) {
      throw new Error("the new token did not become valid in 2 minutes");
    }
    await sleep(2000);
  }
}

// Whether `token` can make a call of `path` under the account.
const allowed = (token: string, path: string) => async () =>
  (
    await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}${path}`,
      { headers: { Authorization: `Bearer ${token}` } },
    )
  ).status === 200;

let readToken: string;
let writeToken: string;
let metadataReadToken: string;
let r2Token: string;

beforeAll(async () => {
  const groups = await tokensCall("GET", "/permission_groups");
  if (!groups.success) throw new Error(JSON.stringify(groups.errors));
  groupIds = new Map(
    groups.result.map((g: { id: string; name: string }) => [g.name, g.id]),
  );

  readToken = await createToken("read", "Workers KV Storage Read");
  writeToken = await createToken("write", "Workers KV Storage Write");
  metadataReadToken = await createToken(
    "meta-read",
    "Workers KV Storage Metadata Read",
  );
  // A token needs at least one permission. This one holds a permission that
  // has nothing to do with KV, so that the test can tell when it is valid.
  r2Token = await createToken("r2-read", "Workers R2 Storage Read");

  // The tokens are valid once they can make a call that they are allowed.
  await waitUntilValid(allowed(readToken, "/storage/kv/namespaces"));
  await waitUntilValid(allowed(writeToken, "/storage/kv/namespaces"));
  await waitUntilValid(allowed(metadataReadToken, "/storage/kv/namespaces"));
  await waitUntilValid(allowed(r2Token, "/r2/buckets"));
}, 600_000);

afterAll(async () => {
  try {
    await removeNamespaces();
  } finally {
    for (const id of createdTokenIds) {
      await tokensCall("DELETE", `/${id}`);
    }
    expect(await tokensWithPrefix()).toEqual([]);
  }
});

const account = { account_id: accountId };
const on = (namespace_id: string) => ({ ...account, namespace_id });
// An id in the namespace id format that no namespace has.
const missing = "0123456789abcdef0123456789abcdef";

// Cloudflare's answer to a call that the token isn't allowed.
const denied = {
  kind: "permission",
  code: "10000",
  status: 401,
  message: "Authentication error",
};

function expectDenied(error: CloudflareError) {
  expectError(error, CloudflarePermissionError, denied);
}

// The ids and titles of the account's namespaces whose titles start with
// `prefix`, read with the account's full token.
async function titledWith(prefix: string) {
  const list = await kv.listNamespaces({ ...account, per_page: 1000 });
  return list.result.filter((n) => n.title.startsWith(prefix));
}

test("with only Workers KV Storage Write, POST, GET list, GET item, PUT and DELETE succeed, and a namespace that doesn't exist gives 404 code 10013", async () => {
  const client = new KV({ token: writeToken });

  const created = await client.createNamespace({
    ...account,
    title: title("perm-w"),
  });
  made.push(created.id);
  expect((await kv.getNamespace(on(created.id))).title).toBe(created.title);

  const list = await client.listNamespaces({ ...account, per_page: 1000 });
  expect(list.result.map((n) => n.id)).toContain(created.id);
  expect(await client.getNamespace(on(created.id))).toEqual(created);

  const renamed = title("perm-w2");
  expect(
    await client.updateNamespace({ ...on(created.id), title: renamed }),
  ).toEqual({ ...created, title: renamed });
  expect((await kv.getNamespace(on(created.id))).title).toBe(renamed);

  await client.deleteNamespace(on(created.id));
  expect((await failure(kv.getNamespace(on(created.id)))).status).toBe(404);

  expectError(
    await failure(client.getNamespace(on(missing))),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "get namespace: 'namespace not found'",
    },
  );
  for (const send of [
    () => client.updateNamespace({ ...on(missing), title: title("perm-w3") }),
    () => client.deleteNamespace(on(missing)),
  ]) {
    expectError(await failure(send()), CloudflareNotFoundError, {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "namespace not found",
    });
  }
});

// Makes a namespace with the full token, then checks that `token` can read
// it and is refused on every write with 401 code 10000, also on a namespace
// that doesn't exist, and that the refused writes changed nothing.
async function readsOnly(token: string, label: string) {
  const client = new KV({ token });
  const namespace = await makeNamespace(label);

  const list = await client.listNamespaces({ ...account, per_page: 1000 });
  expect(list.result.map((n) => n.id)).toContain(namespace.id);
  expect(await client.getNamespace(on(namespace.id))).toEqual(namespace);
  // A read of a namespace that doesn't exist answers not found.
  expectError(
    await failure(client.getNamespace(on(missing))),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "get namespace: 'namespace not found'",
    },
  );

  const refusedTitle = title(`${label}-post`);
  expectDenied(
    await failure(client.createNamespace({ ...account, title: refusedTitle })),
  );
  // The refusal hides whether the namespace exists.
  for (const namespace_id of [namespace.id, missing]) {
    expectDenied(
      await failure(
        client.updateNamespace({
          ...on(namespace_id),
          title: title(`${label}-put`),
        }),
      ),
    );
    expectDenied(await failure(client.deleteNamespace(on(namespace_id))));
  }

  expect(await titledWith(refusedTitle)).toEqual([]);
  expect(await kv.getNamespace(on(namespace.id))).toEqual(namespace);
}

test("with only Workers KV Storage Read, GET list and GET item succeed, and POST, PUT and DELETE are refused with 401 code 10000 'Authentication error', also on a namespace that doesn't exist, and change nothing", async () => {
  await readsOnly(readToken, "perm-r");
});

test("with only Workers KV Storage Metadata Read, GET list and GET item succeed, and POST, PUT and DELETE are refused with 401 code 10000 'Authentication error', also on a namespace that doesn't exist, and change nothing", async () => {
  await readsOnly(metadataReadToken, "perm-m");
});

test("without a KV permission, every call is refused with 401 code 10000 'Authentication error', also on a namespace that doesn't exist, and changes nothing", async () => {
  const client = new KV({ token: r2Token });
  const namespace = await makeNamespace("perm-n");
  const refusedTitle = title("perm-n-post");

  expectDenied(
    await failure(client.createNamespace({ ...account, title: refusedTitle })),
  );
  expectDenied(await failure(client.listNamespaces(account)));
  for (const namespace_id of [namespace.id, missing]) {
    expectDenied(await failure(client.getNamespace(on(namespace_id))));
    expectDenied(
      await failure(
        client.updateNamespace({
          ...on(namespace_id),
          title: title("perm-n-put"),
        }),
      ),
    );
    expectDenied(await failure(client.deleteNamespace(on(namespace_id))));
  }

  expect(await titledWith(refusedTitle)).toEqual([]);
  expect(await kv.getNamespace(on(namespace.id))).toEqual(namespace);
});
