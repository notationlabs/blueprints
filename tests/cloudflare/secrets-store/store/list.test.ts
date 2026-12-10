import { test, expect, beforeAll } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import type { ListStoresInput } from "../../../../blueprints/cloudflare/secrets-store.ts";
import {
  accountId,
  expectError,
  failure,
  secretsStore,
  theStore,
} from "../helpers.ts";

let store: string;
let name: string;

beforeAll(async () => {
  store = await theStore();
  name = (
    await secretsStore.getStore({ account_id: accountId, store_id: store })
  ).name;
});

function list(query: Omit<ListStoresInput, "account_id">) {
  return secretsStore.listStores({ account_id: accountId, ...query });
}

// A refusal of a query value. Its code is the same 1001 as store_not_found's,
// but its status is 400, so it matches the call's `invalid_{parameter}` entry.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "1001",
  status: 400,
  message,
});

test("GET /stores returns the store with the fields of GET, and result_info with page 1, the default per_page of 20, count and total_count", async () => {
  const page = await list({});
  expect(page.result).toEqual([
    await secretsStore.getStore({ account_id: accountId, store_id: store }),
  ]);
  const [item] = page.result;
  expect(Object.keys(item!).sort()).toEqual(
    ["account_id", "created", "id", "modified", "name"].sort(),
  );
  expect(page.result_info).toEqual({
    page: 1,
    per_page: 20,
    count: 1,
    total_count: 1,
  });
});

test("page=2 returns an empty list, with count 0 and the total_count of every page", async () => {
  expect(await list({ page: 2 })).toEqual({
    result: [],
    result_info: { page: 2, per_page: 20, count: 0, total_count: 1 },
  });
  expect(await list({ page: 2, per_page: 1 })).toEqual({
    result: [],
    result_info: { page: 2, per_page: 1, count: 0, total_count: 1 },
  });
});

test("per_page=1 and per_page=100 are accepted and echoed in result_info", async () => {
  for (const per_page of [1, 100]) {
    const page = await list({ per_page });
    expect(page.result.map((s) => s.id)).toEqual([store]);
    expect(page.result_info).toEqual({
      page: 1,
      per_page,
      count: 1,
      total_count: 1,
    });
  }
});

test("per_page above 100, per_page=0 and a negative per_page are refused with 400, code 1001 and invalid_per_page_parameter", async () => {
  for (const per_page of [101, 1000, 0, -1]) {
    expectError(
      await failure(list({ per_page })),
      CloudflareInvalidInputError,
      invalid("invalid_per_page_parameter"),
    );
  }
});

test("page=0 and a negative page are refused with 400, code 1001 and invalid_page_parameter", async () => {
  for (const page of [0, -1]) {
    expectError(
      await failure(list({ page })),
      CloudflareInvalidInputError,
      invalid("invalid_page_parameter"),
    );
  }
});

test("a direction other than asc or desc is refused with 400, code 1001 and invalid_direction_asc_or_desc, and an unknown order isn't refused", async () => {
  expectError(
    await failure(list({ direction: "sideways" as never })),
    CloudflareInvalidInputError,
    invalid("invalid_direction_asc_or_desc"),
  );
  expect(
    (await list({ order: "bogus" as never })).result.map((s) => s.id),
  ).toEqual([store]);
});

// The swapped case of each letter of `text`.
const swapCase = (text: string) =>
  [...text]
    .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
    .join("");

test("search filters by a part of the name, ignoring case: a string that isn't in the name returns an empty list with total_count 0", async () => {
  // The store's name is the account's, so the test can't choose it: it
  // searches for its start, its middle and its whole, and for the whole with
  // the case of each letter swapped, when it has letters.
  const searches = [name.slice(0, Math.min(5, name.length)), name];
  if (name.length >= 3) searches.push(name.slice(1, -1));
  if (swapCase(name) !== name) searches.push(swapCase(name));
  for (const search of searches) {
    expect((await list({ search })).result.map((s) => s.id)).toEqual([store]);
  }
  const absent = "bpzzqq";
  expect(name.toLowerCase()).not.toContain(absent);
  expect(await list({ search: absent })).toEqual({
    result: [],
    result_info: { page: 1, per_page: 20, count: 0, total_count: 0 },
  });
});
