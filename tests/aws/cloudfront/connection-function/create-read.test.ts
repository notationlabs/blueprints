import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import {
  ALLOW,
  CONNECTION,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

const notFound = {
  kind: "not found",
  code: "EntityNotFound",
  status: 404,
  message: "The specified connection function does not exist.",
};

test("CreateConnectionFunction answers the DEVELOPMENT copy with Status UNPUBLISHED, an Id starting cf_, the ARN built from the Id and an ETag, and DescribeConnectionFunction and GetConnectionFunction find it by its Id, Name or ARN", async () => {
  const created = withoutMetadata(
    await fn({ ConnectionFunctionConfig: config("first") }),
  );
  const summary = created.ConnectionFunctionSummary;
  const { Id, Name, ConnectionFunctionArn } = summary;
  expect(Id).toMatch(/^cf_[A-Za-z0-9]+$/);
  expect(ConnectionFunctionArn).toMatch(
    new RegExp(`^arn:aws:cloudfront::\\d{12}:connection-function/${Id}$`),
  );
  expect(created).toEqual({
    ConnectionFunctionSummary: {
      Name,
      Id,
      // A function without a key value store has no KeyValueStoreAssociations.
      ConnectionFunctionConfig: {
        Comment: "first",
        Runtime: "cloudfront-js-2.0",
      },
      ConnectionFunctionArn,
      Status: "UNPUBLISHED",
      Stage: "DEVELOPMENT",
      CreatedTime: expect.any(Date),
      LastModifiedTime: expect.any(Date),
    },
    ETag: expect.any(String),
    Location: `https://cloudfront.amazonaws.com/2020-05-31/connection-function/${ConnectionFunctionArn}`,
  });
  for (const Identifier of [Id, Name, ConnectionFunctionArn]) {
    const described = withoutMetadata(
      await cloudfront.describeConnectionFunction({ Identifier }),
    );
    expect(described).toEqual({
      ConnectionFunctionSummary: {
        ...summary,
        LastModifiedTime: expect.any(Date),
      },
      ETag: created.ETag,
    });
    const got = withoutMetadata(
      await cloudfront.getConnectionFunction({ Identifier }),
    );
    expect({
      ...got,
      ConnectionFunctionCode: text(got.ConnectionFunctionCode),
    }).toEqual({
      ConnectionFunctionCode: ALLOW,
      ETag: created.ETag,
      ContentType: "application/octet-stream",
    });
  }
});

test("DescribeConnectionFunction, GetConnectionFunction and TestConnectionFunction of the LIVE stage of a function that was never published are refused with EntityNotFound 404", async () => {
  const {
    ConnectionFunctionSummary: { Id },
    ETag,
  } = await fn();
  for (const call of [
    () =>
      cloudfront.describeConnectionFunction({ Identifier: Id, Stage: "LIVE" }),
    () => cloudfront.getConnectionFunction({ Identifier: Id, Stage: "LIVE" }),
    () =>
      cloudfront.testConnectionFunction({
        Id,
        IfMatch: ETag,
        Stage: "LIVE",
        ConnectionObject: CONNECTION,
      }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, notFound);
  }
  // The DEVELOPMENT copy is there.
  expect(
    (await cloudfront.describeConnectionFunction({ Identifier: Id }))
      .ConnectionFunctionSummary.Stage,
  ).toBe("DEVELOPMENT");
});

test("CreateConnectionFunction with Tags tags the function, as ListTagsForResource answers", async () => {
  const Items = [
    { Key: "bp-test", Value: "connection-function" },
    { Key: "empty", Value: "" },
  ];
  const created = await fn({
    Tags: { Items },
    ConnectionFunctionCode: bytes(ALLOW),
  });
  const { Tags } = await sdk.listTagsForResource({
    Resource: created.ConnectionFunctionSummary.ConnectionFunctionArn,
  });
  expect(Tags!.Items).toEqual(expect.arrayContaining(Items));
  expect(Tags!.Items).toHaveLength(2);
});
