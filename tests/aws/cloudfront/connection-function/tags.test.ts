import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  ALLOW,
  CONNECTION,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

const sorted = (items: Array<{ Key?: string; Value?: string }> = []) =>
  [...items].sort((a, b) => a.Key!.localeCompare(b.Key!));

test("TagResource adds or changes and UntagResource removes the tags of a connection function by its ARN, as ListTagsForResource answers, and no answer of the function's own calls has them", async () => {
  const created = await fn({
    Tags: { Items: [{ Key: "bp-first", Value: "one-value" }] },
  });
  const { Id, ConnectionFunctionArn: Resource } =
    created.ConnectionFunctionSummary;
  const tags = async () =>
    sorted((await cloudfront.listTagsForResource({ Resource })).Tags?.Items);
  await cloudfront.tagResource({
    Resource,
    Tags: {
      Items: [
        { Key: "bp-first", Value: "changed-value" },
        { Key: "bp-second", Value: "two-value" },
      ],
    },
  });
  expect(await tags()).toEqual([
    { Key: "bp-first", Value: "changed-value" },
    { Key: "bp-second", Value: "two-value" },
  ]);
  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: ["bp-first"] },
  });
  expect(await tags()).toEqual([{ Key: "bp-second", Value: "two-value" }]);

  const updated = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config("updated"),
    ConnectionFunctionCode: bytes(ALLOW),
  });
  const published = await cloudfront.publishConnectionFunction({
    Id,
    IfMatch: updated.ETag,
  });
  const described = await cloudfront.describeConnectionFunction({
    Identifier: Id,
  });
  const code = await cloudfront.getConnectionFunction({ Identifier: Id });
  const tested = await cloudfront.testConnectionFunction({
    Id,
    IfMatch: updated.ETag,
    ConnectionObject: CONNECTION,
  });
  const listed = await cloudfront.listConnectionFunctions({});
  expect(listed.ConnectionFunctions?.some((entry) => entry.Id === Id)).toBe(
    true,
  );
  expectLeftOut(
    {
      CreateConnectionFunction: withoutMetadata(created),
      UpdateConnectionFunction: withoutMetadata(updated),
      PublishConnectionFunction: withoutMetadata(published),
      DescribeConnectionFunction: withoutMetadata(described),
      GetConnectionFunction: {
        ...withoutMetadata(code),
        ConnectionFunctionCode: null,
      },
      ListConnectionFunctions: withoutMetadata(listed),
      TestConnectionFunction: withoutMetadata(tested),
    },
    {
      Tags: null,
      "one-value": "one-value",
      "changed-value": "changed-value",
      "two-value": "two-value",
    },
  );
});
