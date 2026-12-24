import { afterAll, expect, test } from "vitest";
import { bucketName, removeBuckets, track } from "../helpers.ts";
import { list, post, refusal } from "./support.ts";

afterAll(removeBuckets);

const prefix = bucketName("list");
const [a, b, c] = ["a", "b", "c"].map((x) => `${prefix}-${x}`);
const names = async (...args: Parameters<typeof list>) =>
  (await list(...args)).result.buckets.map((bucket) => bucket.name);

test("the list filters by name, orders by name, pages with a cursor and covers one jurisdiction", async () => {
  for (const name of [a, b]) {
    track(name);
    await post({ name });
  }
  track(c, "eu");
  await post({ name: c }, "eu");

  const all = await list({ name_contains: prefix });
  expect(all.result.buckets.map((x) => x.name)).toEqual([a, b]);
  expect(Object.keys(all.result.buckets[0]).sort()).toEqual([
    "creation_date",
    "name",
  ]);
  expect(all.result_info.total_count).toBeGreaterThanOrEqual(2);
  const none = await list({ name_contains: `${prefix}-none` });
  expect(none.result.buckets).toEqual([]);
  expect(none.result_info.total_count).toBeGreaterThanOrEqual(2);
  expect(await names({ name_contains: prefix }, "eu")).toEqual([c]);
  expect(
    await names({ name_contains: prefix, direction: "desc", order: "name" }),
  ).toEqual([b, a]);
  expect(await names({ name_contains: prefix, start_after: a })).toEqual([b]);

  const first = await list({ name_contains: prefix, per_page: 1 });
  expect(first.result.buckets.map((x) => x.name)).toEqual([a]);
  const second = await list({
    name_contains: prefix,
    per_page: 1,
    cursor: first.result_info.cursor,
  });
  expect(second.result.buckets.map((x) => x.name)).toEqual([b]);
  expect(second.result_info.cursor).toBeUndefined();
});

test("the list refuses an uppercase filter, another order or direction, and a bad cursor", async () => {
  const cases = [
    [
      { name_contains: "BP" },
      "10029",
      "name_contains must include only lower alphanumeric and hyphens: [a-z0-9-]",
    ],
    [{ order: "date" }, "10029", "only order=name is supported"],
    [{ direction: "up" }, "10029", "direction must be asc or desc"],
    [{ cursor: "zzz" }, "10023", "Continuation token is not valid."],
  ] as const;
  for (const [query, code, message] of cases) {
    expect(await refusal(list(query))).toEqual({ status: 400, code, message });
  }
});
