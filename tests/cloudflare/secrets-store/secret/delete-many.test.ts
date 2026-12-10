import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  createSecrets,
  expectError,
  failure,
  malformedId,
  missingId,
  removeSecretsNamed,
  secretName,
  secretsStore,
  theStore,
} from "./helpers";

// Every secret of this file has a name that starts with `prefix`.
const prefix = secretName("delmany");
let store: string;

beforeAll(async () => {
  store = await theStore();
});

afterAll(async () => {
  await removeSecretsNamed(store, prefix);
});

// Makes two secrets whose names start with `<prefix>_<label>`, and returns
// their IDs.
async function makeTwo(label: string): Promise<string[]> {
  const made = await createSecrets(store, [
    { name: `${prefix}_${label}_1`, value: "v", scopes: ["workers"] },
    { name: `${prefix}_${label}_2`, value: "v", scopes: ["workers"] },
  ]);
  return made!.map((secret) => secret.id);
}

// The names of the store's secrets that start with `<prefix>_<label>`.
async function namesOf(label: string): Promise<string[]> {
  const { result } = await secretsStore.listSecrets({
    account_id: accountId,
    store_id: store,
    search: `${prefix}_${label}`,
  });
  return result.map((secret) => secret.name!).sort();
}

const deleteSecrets = (ids: string[], store_id = store) =>
  secretsStore.deleteSecrets({ account_id: accountId, store_id, ids });

test("deleteSecrets deletes each secret of ids at once, and answers with result null", async () => {
  const ids = await makeTwo("each");
  expect(await deleteSecrets(ids)).toBeNull();
  expect(await namesOf("each")).toEqual([]);
});

test("deleteSecrets is refused with 404 1001 secret_not_found and deletes nothing when ids has an ID that the store doesn't have, a malformed ID, or an ID twice", async () => {
  const [first, second] = (await makeTwo("none")) as [string, string];
  for (const ids of [
    [first, missingId],
    [second, malformedId],
    [first, first],
  ]) {
    const error = await failure(deleteSecrets(ids));
    expectError(error, CloudflareNotFoundError, {
      kind: "not found",
      code: "1001",
      status: 404,
      message: "secret_not_found",
    });
    expect(error.message).toBe("secret_not_found");
  }
  expect(await namesOf("none")).toEqual([
    `${prefix}_none_1`,
    `${prefix}_none_2`,
  ]);
});

test("deleteSecrets in a store that doesn't exist is refused with 404 1001 store_not_found", async () => {
  const error = await failure(deleteSecrets([missingId], missingId));
  expectError(error, CloudflareNotFoundError, {
    kind: "not found",
    code: "1001",
    status: 404,
    message: "store_not_found",
  });
  expect(error.message).toBe("store_not_found");
});
