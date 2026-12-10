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

// RFC 3339 in UTC, with or without a fraction of a second. Cloudflare sends
// a fraction of up to six digits, such as `2025-08-06T21:26:18.31704Z`.
const utcTimestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

let store: string;

beforeAll(async () => {
  store = await theStore();
});

test("GET of the store returns its id (32 lowercase hex), account_id, name, and created and modified as RFC 3339 UTC timestamps", async () => {
  const got = await secretsStore.getStore({
    account_id: accountId,
    store_id: store,
  });
  expect(Object.keys(got).sort()).toEqual(
    ["account_id", "created", "id", "modified", "name"].sort(),
  );
  expect(got.id).toBe(store);
  expect(got.id).toMatch(/^[0-9a-f]{32}$/);
  expect(got.account_id).toBe(accountId);
  expect(typeof got.name).toBe("string");
  expect(got.name.length).toBeGreaterThan(0);
  expect(got.created).toMatch(utcTimestamp);
  expect(got.modified).toMatch(utcTimestamp);
  expect(Number.isNaN(Date.parse(got.created))).toBe(false);
  expect(Date.parse(got.modified)).toBeGreaterThanOrEqual(
    Date.parse(got.created),
  );
});

// IDs that no store has, in the format of an ID and not.
const missing = [missingId, malformedId];

test("GET of a store ID that doesn't exist, in the format of an ID or not, is refused with 404, code 1001 and store_not_found", async () => {
  for (const id of missing) {
    expect(id).not.toBe(store);
    expectError(
      await failure(
        secretsStore.getStore({ account_id: accountId, store_id: id }),
      ),
      CloudflareNotFoundError,
      notFound,
    );
  }
});
