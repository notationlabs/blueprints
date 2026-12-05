import { randomBytes } from "node:crypto";
import { test, expect, beforeAll, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import { accountId, client, failure, r2, removeBucket } from "./helpers.js";

type ListBucketsInput = Parameters<R2["listBuckets"]>[0];
type ListBucketsOutput = Awaited<ReturnType<R2["listBuckets"]>>;

// The entry for every 10029 of the list. Its template is the whole message, so
// the tests check the message as well.
const invalidQuery = {
  kind: "invalid input",
  code: "10029",
  status: 400,
  message: "{reason}",
};

const prefix = `bp-list-${randomBytes(4).toString("hex")}`;
const small = [0, 1, 2].map((i) => `${prefix}-a-${i}`);
// The middle name doesn't contain `tag`, and sorts between the other two.
const tag = `k${randomBytes(4).toString("hex")}`;
const filtered = [`1-${tag}`, "2-skip", `3-${tag}`].map(
  (s) => `${prefix}-f-${s}`,
);
const made = [...small, ...filtered];

beforeAll(async () => {
  await Promise.all(
    made.map((name) => r2.createBucket({ account_id: accountId, name })),
  );
});

afterAll(async () => {
  await Promise.all(made.map((name) => removeBucket(name)));
});

type Query = Omit<ListBucketsInput, "account_id">;

function list(query: Query) {
  return r2.listBuckets({ account_id: accountId, ...query });
}

function names(res: ListBucketsOutput): string[] {
  return res.result.buckets.map((b) => b.name);
}

// The cursor is "1-" followed by base64 of a URL-encoded JSON object that holds
// only the name to start after. It does not hold the filter.
function decodeCursor(cursor: string | undefined): unknown {
  if (cursor === undefined) throw new Error("the page has no cursor");
  expect(cursor.startsWith("1-")).toBe(true);
  const encoded = Buffer.from(cursor.slice(2), "base64").toString("utf8");
  return JSON.parse(decodeURIComponent(encoded));
}

test("per_page=2 returns 2 buckets and a cursor; the last page has no cursor", async () => {
  const first = await list({ name_contains: `${prefix}-a`, per_page: 2 });
  expect(names(first)).toEqual([small[0], small[1]]);
  expect(first.result_info.per_page).toBe(2);
  const cursor = first.result_info.cursor;
  expect(typeof cursor).toBe("string");
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: small[1] });

  const last = await list({
    name_contains: `${prefix}-a`,
    per_page: 2,
    cursor,
  });
  expect(names(last)).toEqual([small[2]]);
  // On the last page result_info holds only total_count. cursor and per_page
  // are left out, not empty.
  expect(Object.keys(last.result_info)).toEqual(["total_count"]);
  expect("cursor" in last.result_info).toBe(false);
});

test("a cursor sent without name_contains lists the next buckets whether or not they match the filter", async () => {
  const page = await list({ name_contains: tag, per_page: 1 });
  expect(names(page)).toEqual([filtered[0]]);
  const cursor = page.result_info.cursor;
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: filtered[0] });

  const unfiltered = await list({ per_page: 1, cursor });
  expect(names(unfiltered)).toEqual([filtered[1]]);

  const refiltered = await list({ name_contains: tag, per_page: 1, cursor });
  expect(names(refiltered)).toEqual([filtered[2]]);
});

test("per_page accepts 1000, 1001 and 1000000, and refuses 1000001", async () => {
  for (const perPage of [1000, 1001, 1000000]) {
    const res = await list({ name_contains: `${prefix}-a`, per_page: perPage });
    expect(names(res)).toEqual(small);
  }
  const over = await failure(
    list({ name_contains: prefix, per_page: 1000001 }),
  );
  expect(matchError(over, r2.listBuckets)).toEqual(invalidQuery);
  expect(over.message).toBe("per_page must be between 1 and 1000000");
});

test("per_page=0 is accepted, returns no buckets, and its cursor skips the first bucket", async () => {
  // The error for out-of-range values says the minimum is 1, but 0 is accepted.
  const zero = await list({ name_contains: `${prefix}-a`, per_page: 0 });
  expect(names(zero)).toEqual([]);
  expect(zero.result_info.per_page).toBe(0);
  const cursor = zero.result_info.cursor;
  expect(decodeCursor(cursor)).toEqual({ v: 1, startAfter: small[0] });

  const next = await list({ name_contains: `${prefix}-a`, cursor });
  expect(names(next)).toEqual([small[1], small[2]]);
});

test("invalid query values are refused with 400", async () => {
  // per_page "abc" isn't a number, so the types refuse it.
  const abc = () =>
    list({ name_contains: prefix, per_page: "abc" as never as number });
  const cases: [() => Promise<unknown>, object, string][] = [
    [
      () => list({ name_contains: prefix, per_page: -1 }),
      invalidQuery,
      "per_page must be between 1 and 1000000",
    ],
    [abc, invalidQuery, "per_page must be between 1 and 1000000"],
    [
      () => list({ name_contains: prefix, order: "creation_date" }),
      invalidQuery,
      "only order=name is supported",
    ],
    [
      () => list({ name_contains: prefix, cursor: "garbage" }),
      {
        kind: "invalid input",
        code: "10023",
        status: 400,
        message: "Continuation token is not valid.",
      },
      "Continuation token is not valid.",
    ],
  ];
  for (const [send, entry, message] of cases) {
    const error = await failure(send());
    expect(matchError(error, r2.listBuckets)).toEqual(entry);
    expect(error.message).toBe(message);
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
