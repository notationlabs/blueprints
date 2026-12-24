import { afterAll, expect, test } from "vitest";
import { removeBuckets } from "../helpers.ts";
import { api, make, refusal, cleanUp } from "../bucket/support.ts";
import { deleteTags, empty, getTags, putTags, setTags } from "./support.ts";

const buckets: string[] = [];
afterAll(() =>
  cleanUp(...buckets.map((name) => () => deleteTags(name)), removeBuckets),
);
async function bucket(label: string) {
  const name = await make(label);
  buckets.push(name);
  return name;
}

test("a bucket that was never tagged reads with 200, no tags and an empty name", async () => {
  const name = await bucket("untagged");
  expect(await getTags(name)).toEqual(empty(name));
});

test("a PUT replaces all tags, and a PUT with empty, null or no tags removes them", async () => {
  const name = await bucket("replace");
  const set = await setTags(name, { x: "1", y: "2" });
  expect(set).toMatchObject({
    type: "r2_bucket",
    id: name,
    name,
    tags: { x: "1", y: "2" },
  });
  expect(set.etag).toMatch(/^v1:/);
  expect(Date.parse(set.tags_updated_at!)).not.toBeNaN();
  expect(await getTags(name)).toEqual(set);
  await setTags(name, { z: "3" });
  expect((await getTags(name)).tags).toEqual({ z: "3" });
  for (const extra of [{ tags: {} }, { tags: null }, {}]) {
    await setTags(name, { x: "1" });
    await putTags({ resource_type: "r2_bucket", resource_id: name, ...extra });
    expect(await getTags(name), JSON.stringify(extra)).toEqual(empty(name));
  }
});

test("tag keys and values keep case, Unicode and empty values, and invalid ones are refused", async () => {
  const name = await bucket("values");
  const tags = {
    "équipe.x-1_": "Å ü!",
    K: "1",
    k: "2",
    blank: "",
    ["k".repeat(256)]: "v".repeat(1024),
  };
  await setTags(name, tags);
  expect((await getTags(name)).tags).toEqual(tags);
  const cases = [
    [{ "a b": "1" }, "1014", "Invalid tag key"],
    [{ "cf:x": "1" }, "1014", "Invalid tag key"],
    [{ k: 1 }, "1002", "Invalid set payload"],
    [
      { ["k".repeat(257)]: "1" },
      "1011",
      "tag key too long (maximum 256 characters)",
    ],
    [
      { k: "v".repeat(1025) },
      "1012",
      "tag value too long (maximum 1024 characters)",
    ],
  ] as const;
  for (const [bad, code, message] of cases) {
    expect(await refusal(setTags(name, bad))).toEqual({
      status: 400,
      code,
      message,
    });
  }
  expect((await getTags(name)).tags).toEqual(tags);
});

test("an R2 bucket takes at most 25 tags", async () => {
  const name = await bucket("many");
  const tags = (n: number) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, "v"]));
  await setTags(name, tags(25));
  expect(await refusal(setTags(name, tags(26)))).toEqual({
    status: 400,
    code: "1023",
    message: "too many tags on resource",
  });
  expect((await getTags(name)).tags).toEqual(tags(25));
});

test("calls without resource_type or resource_id are refused", async () => {
  const name = await bucket("missing");
  for (const body of [
    { resource_type: "r2_bucket", tags: {} },
    { resource_id: name, tags: {} },
  ]) {
    expect(await refusal(putTags(body))).toEqual({
      status: 400,
      code: "444",
      message: "invalid request",
    });
  }
  for (const method of ["GET", "DELETE"]) {
    for (const query of [
      { resource_type: "r2_bucket" },
      { resource_id: name },
    ]) {
      const answer = await refusal(
        api(`${method} /accounts/{account_id}/tags`, { query }),
      );
      expect(answer).toEqual({
        status: 400,
        code: "1003",
        message: "resource_type and resource_id are required",
      });
    }
  }
});

test("a DELETE removes the tags and succeeds again on an untagged bucket", async () => {
  const name = await bucket("delete");
  await setTags(name, { x: "1" });
  // The answer has no body.
  expect(await deleteTags(name)).toBeUndefined();
  expect(await getTags(name)).toEqual(empty(name));
  expect(await deleteTags(name)).toBeUndefined();
  expect(await getTags(name)).toEqual(empty(name));
});
