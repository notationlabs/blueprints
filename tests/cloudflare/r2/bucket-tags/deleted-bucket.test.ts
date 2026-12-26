import { afterAll, expect, test } from "vitest";
import { bucketCall, removeBuckets } from "../helpers.ts";
import { make, post, refusal, wait, cleanUp } from "../bucket/support.ts";
import { deleteTags, empty, getTags, setTags, tagged } from "./support.ts";

const names: string[] = [];
afterAll(() =>
  cleanUp(...names.map((name) => () => deleteTags(name)), removeBuckets),
);

test("a deleted bucket's tags can be read, listed and deleted for at least two minutes, but not set", async () => {
  const name = await make("gonetag");
  names.push(name);
  const set = await setTags(name, { "bp-gone": name });
  expect(await tagged({ type: "r2_bucket", id: name })).toEqual([set]);
  await bucketCall("DELETE", name);
  for (let i = 0; i < 5; i++) {
    expect(await getTags(name)).toEqual(set);
    expect(await tagged({ type: "r2_bucket", id: name })).toEqual([set]);
    if (i < 4) await wait(30);
  }
  expect(await refusal(setTags(name, { n: "1" }))).toEqual({
    status: 404,
    code: "1008",
    message: "Resource not found",
  });
  await deleteTags(name);
  expect(await getTags(name)).toEqual(empty(name));
  expect(await tagged({ type: "r2_bucket", id: name })).toEqual([]);
});

test("a new bucket with a deleted bucket's name has its tags", async () => {
  const name = await make("backtag");
  names.push(name);
  const set = await setTags(name, { kept: "1" });
  await bucketCall("DELETE", name);
  await wait(65);
  await post({ name });
  expect(await getTags(name)).toEqual(set);
});

test("the tagged resource list filters by id, name and tag", async () => {
  const stem = await make("listtag");
  const other = await make("listtag");
  names.push(stem, other);
  const a = await setTags(stem, { "bp-list": stem });
  const b = await setTags(other, { "bp-list": other });
  expect(await tagged({ type: "r2_bucket", id: stem })).toEqual([a]);
  expect(await tagged({ type: "r2_bucket", name: other })).toEqual([b]);
  expect(await tagged({ type: "r2_bucket", tag: `bp-list=${other}` })).toEqual([
    b,
  ]);
});
