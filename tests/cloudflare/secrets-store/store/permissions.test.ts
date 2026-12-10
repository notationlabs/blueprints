import { test, expect, beforeAll, afterAll } from "vitest";
import {
  CloudflareNotFoundError,
  CloudflarePermissionError,
  CloudflareQuotaExceededError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  client as guarded,
  expectError,
  failure,
  missingId,
  secretsStore,
  settle,
  theStore,
} from "../helpers.ts";
import { createTokens, type Tokens } from "../tokens.ts";

let store: string;
let tokens: Tokens;

beforeAll(async () => {
  store = await theStore();
  tokens = await createTokens("bp-perm-ss-store-");
}, 400_000);

afterAll(async () => {
  await tokens?.remove();
});

const denied = {
  kind: "permission",
  code: "10000",
  status: 403,
  message: "Authentication error",
};

const notFound = {
  kind: "not found",
  code: "1001",
  status: 404,
  message: "store_not_found",
};

// The IDs of the account's stores, read with the full token.
async function storeIds() {
  return (await secretsStore.listStores({ account_id: accountId })).result.map(
    (s) => s.id,
  );
}

test("with only Secrets Store Read, getStore and listStores succeed, and createStore is refused with 403, code 10000 and Authentication error, and makes no store", async () => {
  const client = guarded({ token: tokens.read });

  expect(
    await client.getStore({ account_id: accountId, store_id: store }),
  ).toEqual(
    await secretsStore.getStore({ account_id: accountId, store_id: store }),
  );
  expect(
    (await client.listStores({ account_id: accountId })).result.map(
      (s) => s.id,
    ),
  ).toEqual([store]);

  expectError(
    await failure(
      client.createStore({ account_id: accountId, name: "bp_perm_store" }),
    ),
    CloudflarePermissionError,
    denied,
  );
  expect(await storeIds()).toEqual([store]);
});

test("with only Secrets Store Read, deleteStore of a store ID that doesn't exist is refused with 403, code 10000 and Authentication error, not store_not_found", async () => {
  const client = guarded({ token: tokens.read });
  // Only an ID that no store has. The account's store is never deleted.
  expect(missingId).not.toBe(store);
  expectError(
    await failure(
      client.deleteStore({ account_id: accountId, store_id: missingId }),
    ),
    CloudflarePermissionError,
    denied,
  );
  // getStore of the same ID, which the token is allowed, is a 404.
  expectError(
    await failure(
      client.getStore({ account_id: accountId, store_id: missingId }),
    ),
    CloudflareNotFoundError,
    notFound,
  );
});

test("without a Secrets Store permission, every call of the store is refused with 403, code 10000 and Authentication error, and changes nothing", async () => {
  const client = guarded({ token: tokens.none });
  const before = await secretsStore.getStore({
    account_id: accountId,
    store_id: store,
  });
  expect(missingId).not.toBe(store);

  const calls: [string, () => Promise<unknown>][] = [
    [
      "getStore",
      () => client.getStore({ account_id: accountId, store_id: store }),
    ],
    [
      "getStore of a missing ID",
      () => client.getStore({ account_id: accountId, store_id: missingId }),
    ],
    ["listStores", () => client.listStores({ account_id: accountId })],
    [
      "createStore",
      () =>
        client.createStore({ account_id: accountId, name: "bp_perm_store" }),
    ],
    [
      "deleteStore of a missing ID",
      () => client.deleteStore({ account_id: accountId, store_id: missingId }),
    ],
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

  expect(
    await secretsStore.getStore({ account_id: accountId, store_id: store }),
  ).toEqual(before);
  expect(await storeIds()).toEqual([store]);
});

test("with only Secrets Store Write, getStore and listStores succeed, createStore reaches the quota check (400, 1003) and deleteStore of a missing ID the 404 store_not_found", async () => {
  const client = guarded({ token: tokens.write });

  expect(
    (await client.getStore({ account_id: accountId, store_id: store })).id,
  ).toBe(store);
  expect(
    (await client.listStores({ account_id: accountId })).result.map(
      (s) => s.id,
    ),
  ).toEqual([store]);

  // The token is allowed to create a store; the account's quota refuses it.
  const created = await settle(
    client.createStore({ account_id: accountId, name: "bp_perm_store" }),
  );
  if (created.ok) {
    // Never the account's store: only the one that this call made.
    const id = (created.body as { id: string }).id;
    if (id !== store) {
      await secretsStore.deleteStore({ account_id: accountId, store_id: id });
    }
    throw new Error(`the create succeeded: ${JSON.stringify(created.body)}`);
  }
  expectError(created.error, CloudflareQuotaExceededError, {
    kind: "quota",
    code: "1003",
    status: 400,
    message: "maximum_stores_exceeded",
  });

  expect(missingId).not.toBe(store);
  expectError(
    await failure(
      client.deleteStore({ account_id: accountId, store_id: missingId }),
    ),
    CloudflareNotFoundError,
    notFound,
  );
});
