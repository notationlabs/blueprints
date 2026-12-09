import { test, expect, beforeAll, afterAll } from "vitest";
import { CloudflareQuotaExceededError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  secretsStore,
  settle,
  theStore,
} from "../helpers.ts";

const quota = {
  kind: "quota",
  code: "1003",
  status: 400,
  message: "maximum_stores_exceeded",
};

// The ID of the account's own store. It must never be deleted.
let original: string;
// Stores that a create made when it should have been refused. Only these are
// deleted afterwards.
const madeByMistake: string[] = [];

beforeAll(async () => {
  original = await theStore();
});

afterAll(async () => {
  for (const id of madeByMistake) {
    if (id === original) continue;
    await secretsStore
      .deleteStore({ account_id: accountId, store_id: id })
      .catch(() => {});
  }
});

// Sends a create that must be refused. A create that succeeds records the
// new store for deletion, and fails the test.
async function refusedCreate(body: Record<string, unknown>) {
  const outcome = await settle(
    secretsStore.createStore({ account_id: accountId, ...body } as never),
  );
  if (outcome.ok) {
    madeByMistake.push((outcome.body as { id: string }).id);
    throw new Error(`the create succeeded: ${JSON.stringify(outcome.body)}`);
  }
  return outcome.error;
}

test("while the account has its one store, POST /stores is refused with 400, code 1003 and maximum_stores_exceeded, and the account still has only that store", async () => {
  const error = await refusedCreate({ name: "bp_second_store" });
  expectError(error, CloudflareQuotaExceededError, quota);

  const { result } = await secretsStore.listStores({ account_id: accountId });
  expect(result.map((s) => s.id)).toEqual([original]);
});

test("the store quota is checked before the body: a body without name, and one with an empty name, are refused with the same 1003 maximum_stores_exceeded", async () => {
  expectError(await refusedCreate({}), CloudflareQuotaExceededError, quota);
  expectError(
    await refusedCreate({ name: "" }),
    CloudflareQuotaExceededError,
    quota,
  );

  const { result } = await secretsStore.listStores({ account_id: accountId });
  expect(result.map((s) => s.id)).toEqual([original]);
});
