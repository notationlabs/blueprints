import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ok } from "../helpers.ts";
import {
  GuardError,
  call,
  client,
  fetchWithStatus,
  missingId,
  setAccountStore,
} from "./guard.ts";

// These tests don't reach Cloudflare: fetch is replaced, and its calls show
// which requests the guard let through.

const account_id = "a".repeat(32);
// An ID that no call of this file made, such as the account's store's.
const other = "1".repeat(32);

let fetch: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetch = vi.fn(async () => Response.json(ok({ id: "2".repeat(32) })));
  vi.stubGlobal("fetch", fetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const secretsStore = client({ token: "token" });

test("deleteStore of a store that the file didn't make throws a GuardError, from the client and from call, without sending a request", async () => {
  await expect(
    secretsStore.deleteStore({ account_id, store_id: other }),
  ).rejects.toThrow(GuardError);
  await expect(
    call(
      "DELETE /accounts/{account_id}/secrets_store/stores/{store_id}",
      { path: { account_id, store_id: other } },
      { token: "token" },
    ),
  ).rejects.toThrow(GuardError);
  expect(fetch).not.toHaveBeenCalled();
});

test("a call that isn't a GET and that the guard has no rule for throws a GuardError without sending a request", async () => {
  await expect(
    call(
      "PATCH /accounts/{account_id}/secrets_store/stores/{store_id}",
      { path: { account_id, store_id: missingId }, body: {} },
      { token: "token" },
    ),
  ).rejects.toThrow(GuardError);
  expect(fetch).not.toHaveBeenCalled();
});

test("deleteStore of the all-zero ID, and of a store that createStore made, are sent", async () => {
  await secretsStore.deleteStore({ account_id, store_id: missingId });
  const { id } = await secretsStore.createStore({ account_id, name: "x" });
  await secretsStore.deleteStore({ account_id, store_id: id });
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("reads are sent", async () => {
  await secretsStore.getStore({ account_id, store_id: other });
  expect(fetch).toHaveBeenCalledOnce();
});

const accountStore = "3".repeat(32);
const SECRETS =
  "/accounts/{account_id}/secrets_store/stores/{store_id}/secrets";

test("updateSecret, deleteSecret and duplicateSecret of a secret that the file didn't make, in the account's store, throw a GuardError without sending a request", async () => {
  setAccountStore(accountStore);
  const on = { account_id, store_id: accountStore, secret_id: other };
  await expect(
    secretsStore.updateSecret({ ...on, comment: "x" }),
  ).rejects.toThrow(GuardError);
  await expect(secretsStore.deleteSecret(on)).rejects.toThrow(GuardError);
  await expect(
    secretsStore.duplicateSecret({ ...on, name: "x", scopes: ["workers"] }),
  ).rejects.toThrow(GuardError);
  await expect(
    call(`PATCH ${SECRETS}/{secret_id}`, { path: on, body: {} }),
  ).rejects.toThrow(GuardError);
  await expect(
    fetchWithStatus(`DELETE ${SECRETS}/{secret_id}`, on),
  ).rejects.toThrow(GuardError);
  expect(fetch).not.toHaveBeenCalled();
});

test("deleteSecrets of a secret that the file didn't make, or without IDs, throws a GuardError, from the client and from call, without sending a request", async () => {
  setAccountStore(accountStore);
  const store = { account_id, store_id: accountStore };
  await expect(
    secretsStore.deleteSecrets({ ...store, ids: [missingId, other] }),
  ).rejects.toThrow(GuardError);
  await expect(
    secretsStore.deleteSecrets({ ...store, ids: [] }),
  ).rejects.toThrow(GuardError);
  await expect(
    call(`DELETE ${SECRETS}`, { path: store, body: { ids: [other] } }),
  ).rejects.toThrow(GuardError);
  await expect(call(`DELETE ${SECRETS}`, { path: store })).rejects.toThrow(
    GuardError,
  );
  expect(fetch).not.toHaveBeenCalled();
});

test("a create of secrets in a store other than the account's store, which the file didn't make, throws a GuardError without sending a request", async () => {
  setAccountStore(accountStore);
  await expect(
    call(`POST ${SECRETS}`, {
      path: { account_id, store_id: other },
      body: [],
    }),
  ).rejects.toThrow(GuardError);
  expect(fetch).not.toHaveBeenCalled();
});

test("a secret that a create in the account's store made may be changed and deleted", async () => {
  setAccountStore(accountStore);
  const made = "4".repeat(32);
  fetch.mockImplementation(async () => Response.json(ok([{ id: made }])));
  await call(
    `POST ${SECRETS}`,
    {
      path: { account_id, store_id: accountStore },
      body: [],
    },
    { token: "token" },
  );
  const on = { account_id, store_id: accountStore, secret_id: made };
  await secretsStore.updateSecret({ ...on, comment: "x" });
  await secretsStore.deleteSecret(on);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("a secret that createSecrets made may be deleted with deleteSecrets", async () => {
  setAccountStore(accountStore);
  const made = "5".repeat(32);
  fetch.mockImplementation(async () => Response.json(ok([{ id: made }])));
  const store = { account_id, store_id: accountStore };
  await secretsStore.createSecrets({
    ...store,
    body: [{ name: "x", value: "v", scopes: ["workers"] }],
  });
  await secretsStore.deleteSecrets({ ...store, ids: [made, missingId] });
  expect(fetch).toHaveBeenCalledTimes(2);
});

// The guard checks only the calls that go through it.
test("no other file of the Secrets Store tests makes a client, imports the transport's call, or fetches a Secrets Store URL", () => {
  const dir = import.meta.dirname;
  const files = fs
    .readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts"))
    .filter((file) => !["guard.ts", "guard.test.ts"].includes(file));
  const offending = files.filter((file) => {
    const text = fs.readFileSync(path.join(dir, file), "utf8");
    return (
      /new SecretsStore\(/.test(text) ||
      /import\s*\{[^}]*\bcall\b[^}]*\}\s*from\s*"[^"]*transport/.test(text) ||
      /fetch\(\s*`[^`]*secrets_store/.test(text)
    );
  });
  expect(files.length).toBeGreaterThan(0);
  expect(offending).toEqual([]);
});
