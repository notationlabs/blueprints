import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import { fetchWithStatus } from "../guard.ts";
import {
  accountId,
  expectError,
  failure,
  makeSecret,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

const prefix = secretName("delete");
let store: string;

beforeAll(async () => {
  store = await theStore();
});

afterAll(async () => {
  await removeSecretsNamed(store, prefix);
});

const notFound = {
  kind: "not found",
  code: "1001",
  status: 404,
  message: "secret_not_found",
};

const on = (id: string) => ({
  account_id: accountId,
  store_id: store,
  secret_id: id,
});

// The transport returns the answer's body but not its HTTP status.
function deleteWithStatus(id: string) {
  return fetchWithStatus(
    "DELETE /accounts/{account_id}/secrets_store/stores/{store_id}/secrets/{secret_id}",
    { account_id: accountId, store_id: store, secret_id: id },
  );
}

async function waitUntilActive(id: string) {
  for (let i = 0; i < 120; i++) {
    if ((await secretsStore.getSecret(on(id))).status === "active") return;
    await sleep(500);
  }
  throw new Error(`secret ${id} did not become active`);
}

test("a delete answers 202 with result null, and the secret is gone at once", async () => {
  const name = `${prefix}_gone`;
  const secret = await makeSecret(store, name);
  await waitUntilActive(secret.id);

  const answer = await deleteWithStatus(secret.id);
  expect(answer).toEqual({
    status: 202,
    body: { result: null, success: true, errors: [], messages: [] },
  });

  const error = await failure(secretsStore.getSecret(on(secret.id)));
  expectError(error, CloudflareNotFoundError, notFound);
  expect(error.message).toBe("secret_not_found");

  const again = await failure(secretsStore.deleteSecret(on(secret.id)));
  expectError(again, CloudflareNotFoundError, notFound);
  expect(again.message).toBe("secret_not_found");
});

test("listSecrets does not show a deleted secret in the 10 seconds after the delete, with any status", async () => {
  const name = `${prefix}_unlisted`;
  const secret = await makeSecret(store, name);
  await waitUntilActive(secret.id);
  await secretsStore.deleteSecret(on(secret.id));

  // Polls for 10 seconds, in case a deleted secret shows for a while.
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    const { result } = await secretsStore.listSecrets({
      account_id: accountId,
      store_id: store,
      search: name,
    });
    seen.push(...result.map((listed) => `${listed.id}:${listed.status}`));
    await sleep(1000);
  }
  expect(seen).toEqual([]);
}, 60_000);

test("a secret that is still pending can be deleted", async () => {
  const secret = await makeSecret(store, `${prefix}_pending`);
  expect(secret.status).toBe("pending");

  const answer = await deleteWithStatus(secret.id);
  expect(answer.status).toBe(202);
  expectError(
    await failure(secretsStore.getSecret(on(secret.id))),
    CloudflareNotFoundError,
    notFound,
  );
});

test("the name of a deleted secret can be created again at once, with a new id", async () => {
  const name = `${prefix}_reuse`;
  const first = await makeSecret(store, name);
  await waitUntilActive(first.id);
  await secretsStore.deleteSecret(on(first.id));

  const second = await makeSecret(store, name);
  expect(second).toMatchObject({ name, status: "pending" });
  expect(second.id).not.toBe(first.id);
});
