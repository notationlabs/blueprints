import { test, expect, beforeAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createSecrets,
  expectError,
  failure,
  missingId,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

const storeNotFound = {
  kind: "not found",
  code: "1001",
  status: 404,
  message: "store_not_found",
};

const secretNotFound = {
  kind: "not found",
  code: "1001",
  status: 404,
  message: "secret_not_found",
};

async function expectNotFound(
  call: Promise<unknown>,
  entry: typeof storeNotFound,
) {
  const error = await failure(call);
  expectError(error, CloudflareNotFoundError, entry);
  expect(error.message).toBe(entry.message);
}

const inMissingStore = {
  account_id: accountId,
  store_id: missingId,
  secret_id: missingId,
};

let store: string;

beforeAll(async () => {
  store = await theStore();
});

test("getSecret in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  await expectNotFound(secretsStore.getSecret(inMissingStore), storeNotFound);
});

test("listSecrets in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  await expectNotFound(
    secretsStore.listSecrets({ account_id: accountId, store_id: missingId }),
    storeNotFound,
  );
});

test("updateSecret in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  await expectNotFound(
    secretsStore.updateSecret({ ...inMissingStore, comment: "x" }),
    storeNotFound,
  );
});

test("deleteSecret in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  await expectNotFound(
    secretsStore.deleteSecret(inMissingStore),
    storeNotFound,
  );
});

test("a create in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  await expectNotFound(
    createSecrets(missingId, [
      { name: secretName("nostore"), value: "v", scopes: ["workers"] },
    ]),
    storeNotFound,
  );
});

test("getSecret, updateSecret and deleteSecret of a secret that the store doesn't have are refused with 404 1001 secret_not_found", async () => {
  const missing = {
    account_id: accountId,
    store_id: store,
    secret_id: missingId,
  };
  await expectNotFound(secretsStore.getSecret(missing), secretNotFound);
  await expectNotFound(
    secretsStore.updateSecret({ ...missing, comment: "x" }),
    secretNotFound,
  );
  await expectNotFound(secretsStore.deleteSecret(missing), secretNotFound);
});

test("a secret id that isn't 32 hex characters is refused with 404 1001 secret_not_found", async () => {
  await expectNotFound(
    secretsStore.getSecret({
      account_id: accountId,
      store_id: store,
      secret_id: "not-an-id",
    }),
    secretNotFound,
  );
});
