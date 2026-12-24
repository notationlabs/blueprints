import { afterAll, expect, test } from "vitest";
import { bucketName, removeBuckets, track } from "../helpers.ts";
import { make, post, refusal, cleanUp } from "../bucket/support.ts";
import { deleteTags, empty, getTags, setTags, tagged } from "./support.ts";

const names: string[] = [];
afterAll(() =>
  cleanUp(...names.map((name) => () => deleteTags(name)), removeBuckets),
);

const internal = {
  status: 500,
  code: "777",
  message: "internal service error",
};
const notFound = { status: 404, code: "1008", message: "Resource not found" };

test("resource_id is the bucket name, and a jurisdiction prefix reads empty and can't be written", async () => {
  const name = await make("tagid");
  names.push(name);
  track(name, "eu");
  await post({ name }, "eu");
  await setTags(name, { x: "1" });
  for (const prefix of ["default_", "eu_"]) {
    names.push(prefix + name);
    expect(await getTags(prefix + name)).toEqual(empty(prefix + name));
    expect(await refusal(setTags(prefix + name, { y: "1" }))).toEqual(internal);
  }
  expect((await getTags(name)).tags).toEqual({ x: "1" });
});

test("a bucket that only exists in the eu or us jurisdiction can't be tagged", async () => {
  for (const jurisdiction of ["eu", "us"] as const) {
    const name = track(bucketName(`${jurisdiction}tag`), jurisdiction);
    names.push(name);
    await post({ name }, jurisdiction);
    expect(await refusal(setTags(name, { x: "1" }))).toEqual(notFound);
    expect(await tagged({ type: "r2_bucket", id: name })).toEqual([]);
    if (jurisdiction === "eu") {
      names.push(`eu_${name}`);
      expect(await refusal(setTags(`eu_${name}`, { x: "1" }))).toEqual(
        internal,
      );
    }
  }
});

test("a PUT for a name with no bucket is refused with 404 1008, and a GET and DELETE of it succeed", async () => {
  const name = bucketName("notag");
  names.push(name);
  expect(await refusal(setTags(name, { x: "1" }))).toEqual(notFound);
  expect(await getTags(name)).toEqual(empty(name));
  await deleteTags(name);
});
