import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import type { SecretsStore } from "../../../../blueprints/cloudflare/secrets-store.ts";
import { createTokens, type Tokens } from "../tokens.ts";
import {
  accountId,
  client as guarded,
  expectError,
  failure,
  makeSecret,
  removeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
  type Secret,
} from "./helpers";

// The secrets that the tests make, and the names of secrets that a create or
// a duplicate with a limited token may have made. All start with `bp_`.
const secrets: string[] = [];
const createdNames: string[] = [];

let store: string;
let tokens: Tokens;

beforeAll(async () => {
  store = await theStore();
  tokens = await createTokens("bp-perm-ss-secret-");
}, 400_000);

afterAll(async () => {
  try {
    for (const id of secrets) await removeSecret(store, id);
    for (const name of createdNames) await removeSecretsNamed(store, name);
  } finally {
    await tokens?.remove();
  }
});

const denied = {
  kind: "permission",
  code: "10000",
  status: 403,
  message: "Authentication error",
};

// Makes a `bp_` secret with the account's full token, and waits until it is
// active. A new secret is `pending` for some seconds, and becoming active
// changes its `modified`, so a test compares reads only after that.
async function bpSecret(label: string): Promise<Secret> {
  const secret = await makeSecret(store, secretName(label));
  secrets.push(secret.id);
  const start = Date.now();
  while ((await secretsStore.getSecret(on(secret))).status !== "active") {
    if (Date.now() - start > 120_000) {
      throw new Error("the new secret did not become active in 2 minutes");
    }
    await sleep(2000);
  }
  return secret;
}

// A create of one secret named `name`, with `client`.
function createWith(client: SecretsStore, name: string) {
  createdNames.push(name);
  return client.createSecrets({
    account_id: accountId,
    store_id: store,
    body: [{ name, value: "test-value", scopes: ["workers"] }],
  });
}

// A duplicate of `secret`, which the test made, to `name`, with `client`.
function duplicateWith(client: SecretsStore, secret: Secret, name: string) {
  expect(secrets).toContain(secret.id);
  createdNames.push(name);
  return client.duplicateSecret({ ...on(secret), name, scopes: ["workers"] });
}

// The secrets whose name is `name`, read with the full token.
async function secretsNamed(name: string) {
  const { result } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: name,
  });
  return result.filter((s) => s.name === name);
}

const on = (secret: Secret) => ({
  account_id: accountId,
  store_id: store,
  secret_id: secret.id,
});

test("with only Secrets Store Read, getSecret and listSecrets succeed; createSecrets, duplicateSecret, updateSecret and deleteSecret are refused with 403, code 10000 and Authentication error, and change nothing", async () => {
  const client = guarded({ token: tokens.read });
  const secret = await bpSecret("perm_r");
  const before = await secretsStore.getSecret(on(secret));

  expect(await client.getSecret(on(secret))).toEqual(before);
  const listed = await client.listSecrets({
    account_id: accountId,
    store_id: store,
    search: secret.name,
  });
  expect(listed.result.map((s) => s.id)).toEqual([secret.id]);

  const name = secretName("perm_r_new");
  expectError(
    await failure(createWith(client, name)),
    CloudflarePermissionError,
    denied,
  );
  const copy = secretName("perm_r_copy");
  expectError(
    await failure(duplicateWith(client, secret, copy)),
    CloudflarePermissionError,
    denied,
  );
  expectError(
    await failure(
      client.updateSecret({ ...on(secret), comment: "changed by read" }),
    ),
    CloudflarePermissionError,
    denied,
  );
  expectError(
    await failure(client.deleteSecret(on(secret))),
    CloudflarePermissionError,
    denied,
  );

  expect(await secretsStore.getSecret(on(secret))).toEqual(before);
  expect(await secretsNamed(name)).toEqual([]);
  expect(await secretsNamed(copy)).toEqual([]);
});

test("without a Secrets Store permission, every call of the secret is refused with 403, code 10000 and Authentication error, and changes nothing", async () => {
  const client = guarded({ token: tokens.none });
  const secret = await bpSecret("perm_n");
  const before = await secretsStore.getSecret(on(secret));
  const name = secretName("perm_n_new");
  const copy = secretName("perm_n_copy");

  const calls: [string, () => Promise<unknown>][] = [
    ["getSecret", () => client.getSecret(on(secret))],
    [
      "listSecrets",
      () => client.listSecrets({ account_id: accountId, store_id: store }),
    ],
    ["createSecrets", () => createWith(client, name)],
    ["duplicateSecret", () => duplicateWith(client, secret, copy)],
    [
      "updateSecret",
      () => client.updateSecret({ ...on(secret), comment: "changed" }),
    ],
    ["deleteSecret", () => client.deleteSecret(on(secret))],
  ];
  for (const [method, send] of calls) {
    const error = await failure(send());
    // The call is in the compared value, so that a failure names it.
    expect({
      method,
      class: error.constructor,
      status: error.status,
      code: error.code,
      message: error.message,
    }).toEqual({
      method,
      class: CloudflarePermissionError,
      status: 403,
      code: "10000",
      message: "Authentication error",
    });
  }

  expect(await secretsStore.getSecret(on(secret))).toEqual(before);
  expect(await secretsNamed(name)).toEqual([]);
  expect(await secretsNamed(copy)).toEqual([]);
});

test("with only Secrets Store Write, getSecret, listSecrets, createSecrets, updateSecret, duplicateSecret and deleteSecret succeed", async () => {
  const client = guarded({ token: tokens.write });
  const secret = await bpSecret("perm_w");

  expect((await client.getSecret(on(secret))).id).toBe(secret.id);
  const listed = await client.listSecrets({
    account_id: accountId,
    store_id: store,
    search: secret.name,
  });
  expect(listed.result.map((s) => s.id)).toEqual([secret.id]);

  const updated = await client.updateSecret({
    ...on(secret),
    comment: "changed by write",
  });
  expect(updated).toMatchObject({ id: secret.id, comment: "changed by write" });
  expect((await secretsStore.getSecret(on(secret))).comment).toBe(
    "changed by write",
  );

  const copyName = secretName("perm_w_copy");
  const copy = await duplicateWith(client, secret, copyName);
  secrets.push(copy.id);
  expect(copy.name).toBe(copyName);
  expect((await secretsNamed(copyName)).map((s) => s.id)).toEqual([copy.id]);

  await client.deleteSecret(on(secret));
  expect(await secretsNamed(secret.name)).toEqual([]);

  const name = secretName("perm_w_new");
  const made = await createWith(client, name);
  secrets.push(...made.map((s) => s.id));
  expect(made.map((s) => s.name)).toEqual([name]);
});
