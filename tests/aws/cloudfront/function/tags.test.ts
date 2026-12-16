import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  functionInput,
  functions,
  malformed,
} from "./helpers.ts";

const fn = functions();

const byKey = (items: { Key?: string }[]) =>
  [...items].sort((a, b) => a.Key!.localeCompare(b.Key!));

test("CreateFunction tags the function with Tags, which ListTagsForResource answers for the function's ARN, a tag without a Value with an empty one; TagResource and UntagResource change them", async () => {
  const created = await fn({
    Tags: { Items: [{ Key: "team", Value: "edge" }, { Key: "empty" }] },
  });
  const Resource = created.FunctionSummary!.FunctionMetadata!.FunctionARN;
  const tags = async () =>
    byKey(
      (await cloudfront.listTagsForResource({ Resource })).Tags?.Items ?? [],
    );
  expect(await tags()).toEqual([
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
  expect(await tags()).toEqual([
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

test("CreateFunction refuses a tag key with a character outside the tag pattern with MalformedXML", async () => {
  const input = functionInput({
    Tags: { Items: [{ Key: "a*b", Value: "x" }] },
  });
  fn.track(input.Name);
  expectError(
    await failure(cloudfront.createFunction(input)),
    AwsInvalidInputError,
    {
      ...malformed,
      message:
        "1 validation error detected: Value 'a*b' at 'tags.items.1.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
    },
  );
});
