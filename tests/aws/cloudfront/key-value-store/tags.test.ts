import { expect, test } from "vitest";
import { cloudfront, stores } from "./helpers.ts";

const store = stores();

test("the Tags sent with CreateKeyValueStore are answered by ListTagsForResource, and TagResource and UntagResource change them", async () => {
  const created = await store({
    Tags: {
      Items: [{ Key: "team", Value: "edge" }, { Key: "empty" }],
    },
  });
  const Resource = created.KeyValueStore.ARN;
  const tags = async () =>
    (await cloudfront.listTagsForResource({ Resource })).Tags?.Items ?? [];
  const byKey = (items: { Key?: string }[]) =>
    [...items].sort((a, b) => a.Key!.localeCompare(b.Key!));

  // A tag sent without a Value is answered with an empty Value.
  expect(byKey(await tags())).toEqual([
    { Key: "empty", Value: "" },
    { Key: "team", Value: "edge" },
  ]);

  await cloudfront.tagResource({
    Resource,
    Tags: {
      Items: [
        { Key: "team", Value: "platform" },
        { Key: "added", Value: "yes" },
      ],
    },
  });
  expect(byKey(await tags())).toEqual([
    { Key: "added", Value: "yes" },
    { Key: "empty", Value: "" },
    { Key: "team", Value: "platform" },
  ]);

  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: ["empty", "team"] },
  });
  expect(await tags()).toEqual([{ Key: "added", Value: "yes" }]);
});
