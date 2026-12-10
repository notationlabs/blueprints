import { test, expect, beforeAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  malformedId,
  missingId,
  secretsStore,
  theStore,
} from "../helpers.ts";

const notFound = {
  kind: "not found",
  code: "1001",
  status: 404,
  message: "store_not_found",
};

let store: string;

beforeAll(async () => {
  store = await theStore();
});

// IDs that no store has, in the format of an ID and not. The guard refuses a
// delete of any other store.
const missing = [missingId, malformedId];

test("DELETE of a store ID that doesn't exist, in the format of an ID or not, is refused with 404, code 1001 and store_not_found", async () => {
  for (const id of missing) {
    expect(id).not.toBe(store);
    expectError(
      await failure(
        secretsStore.deleteStore({ account_id: accountId, store_id: id }),
      ),
      CloudflareNotFoundError,
      notFound,
    );
  }
  // The account's store is still there.
  expect(
    (await secretsStore.getStore({ account_id: accountId, store_id: store }))
      .id,
  ).toBe(store);
});
