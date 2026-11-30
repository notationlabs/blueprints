import { randomBytes } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import { accountId, api, client, deleteBucket } from "./helpers.js";

const prefix = `bp-list-${randomBytes(4).toString("hex")}`;
const small = [0, 1, 2].map((i) => `${prefix}-a-${i}`);
// The middle name doesn't contain `tag`, and sorts between the other two.
const tag = `k${randomBytes(4).toString("hex")}`;
const filtered = [`1-${tag}`, "2-skip", `3-${tag}`].map(
  (s) => `${prefix}-f-${s}`,
);
const made = [...small, ...filtered];

beforeAll(async () => {
  const results = await Promise.all(
    made.map((name) => api("POST", "", { body: { name } })),
  );
  for (const res of results) expect(res.status).toBe(200);
});

afterAll(async () => {
  await Promise.all(made.map((name) => deleteBucket(name)));
});

function list(query: Record<string, string>) {
  return api("GET", `?${new URLSearchParams(query)}`);
}

function names(res: { body: { result: any } }): string[] {
  return res.body.result.buckets.map((b: { name: string }) => b.name);
}

// The cursor is "1-" followed by base64 of a URL-encoded JSON object that holds
// only the name to start after. It does not hold the filter.
function decodeCursor(cursor: string): unknown {
  expect(cursor.startsWith("1-")).toBe(true);
  const encoded = Buffer.from(cursor.slice(2), "base64").toString("utf8");
  return JSON.parse(decodeURIComponent(encoded));
}

test("per_page=2 returns 2 buckets and a cursor; the last page has no cursor", async () => {
  const first = await list({ name_contains: `${prefix}-a`, per_page: "2" });
  expect(first.status).toBe(200);
  expect(names(first)).toEqual([small[0], small[1]]);
  expect(first.body.result_info.per_page).toBe(2);
  const cursor = first.body.result_info.cursor;
  expect(typeof cursor).toBe("string");
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: small[1] });

  const last = await list({
    name_contains: `${prefix}-a`,
    per_page: "2",
    cursor,
  });
  expect(last.status).toBe(200);
  expect(names(last)).toEqual([small[2]]);
  // On the last page result_info holds only total_count.
  expect(Object.keys(last.body.result_info)).toEqual(["total_count"]);
});

test("a cursor sent without name_contains lists the next buckets whether or not they match the filter", async () => {
  const page = await list({ name_contains: tag, per_page: "1" });
  expect(page.status).toBe(200);
  expect(names(page)).toEqual([filtered[0]]);
  const cursor = page.body.result_info.cursor;
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: filtered[0] });

  const unfiltered = await list({ per_page: "1", cursor });
  expect(unfiltered.status).toBe(200);
  expect(names(unfiltered)).toEqual([filtered[1]]);

  const refiltered = await list({ name_contains: tag, per_page: "1", cursor });
  expect(refiltered.status).toBe(200);
  expect(names(refiltered)).toEqual([filtered[2]]);
});

test("per_page accepts 1000, 1001 and 1000000, and refuses 1000001", async () => {
  for (const perPage of ["1000", "1001", "1000000"]) {
    const res = await list({ name_contains: `${prefix}-a`, per_page: perPage });
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(small);
  }
  const over = await list({ name_contains: prefix, per_page: "1000001" });
  expect(over.status).toBe(400);
  expect(over.body.errors).toEqual([
    { code: 10029, message: "per_page must be between 1 and 1000000" },
  ]);
});

test("per_page=0 is accepted, returns no buckets, and its cursor skips the first bucket", async () => {
  // The error for out-of-range values says the minimum is 1, but 0 is accepted.
  const zero = await list({ name_contains: `${prefix}-a`, per_page: "0" });
  expect(zero.status).toBe(200);
  expect(names(zero)).toEqual([]);
  expect(zero.body.result_info.per_page).toBe(0);
  const cursor = zero.body.result_info.cursor;
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: small[0] });

  const next = await list({ name_contains: `${prefix}-a`, cursor });
  expect(names(next)).toEqual([small[1], small[2]]);
});

test("invalid query values are refused with 400", async () => {
  const cases: [Record<string, string>, number, string][] = [
    [{ per_page: "-1" }, 10029, "per_page must be between 1 and 1000000"],
    [{ per_page: "abc" }, 10029, "per_page must be between 1 and 1000000"],
    [{ order: "creation_date" }, 10029, "only order=name is supported"],
    [{ cursor: "garbage" }, 10023, "Continuation token is not valid."],
  ];
  for (const [query, code, message] of cases) {
    const res = await list({ name_contains: prefix, ...query });
    expect(res.status).toBe(400);
    expect(res.body.errors).toEqual([{ code, message }]);
  }
});

test("the SDK's list returns only the buckets, without result_info", async () => {
  const res = await client.r2.buckets.list({
    account_id: accountId,
    name_contains: `${prefix}-a`,
    per_page: 2,
  });
  expect(Object.keys(res)).toEqual(["buckets"]);
  expect(res.buckets?.map((b) => b.name)).toEqual([small[0], small[1]]);
});
