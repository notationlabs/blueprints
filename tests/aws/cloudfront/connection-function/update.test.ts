import { expect, test } from "vitest";
import {
  DENY,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  text,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

test("UpdateConnectionFunction changes the Comment and code, answers a new ETag and LastModifiedTime, and keeps the Id, Name, ARN and CreatedTime, by which DescribeConnectionFunction still finds the function", async () => {
  const created = await fn({ ConnectionFunctionConfig: config("first") });
  const { Id } = created.ConnectionFunctionSummary;
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  // The read answers a later LastModifiedTime than the create, with no call
  // in between.
  expect(
    before.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  ).toBeGreaterThan(
    created.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  );

  const updated = withoutMetadata(
    await cloudfront.updateConnectionFunction({
      Id,
      IfMatch: before.ETag,
      ConnectionFunctionConfig: config("second"),
      ConnectionFunctionCode: bytes(DENY),
    }),
  );
  const { Name, ConnectionFunctionArn, CreatedTime } =
    before.ConnectionFunctionSummary;
  expect(updated).toEqual({
    ConnectionFunctionSummary: {
      Name,
      Id,
      ConnectionFunctionConfig: {
        Comment: "second",
        Runtime: "cloudfront-js-2.0",
      },
      ConnectionFunctionArn,
      Status: "UNPUBLISHED",
      Stage: "DEVELOPMENT",
      CreatedTime,
      LastModifiedTime: expect.any(Date),
    },
    ETag: expect.any(String),
  });
  expect(updated.ETag).not.toBe(before.ETag);
  expect(
    updated.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  ).toBeGreaterThan(
    before.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  );

  // The first read after the update shows the change.
  const after = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  expect(after).toEqual({
    ConnectionFunctionSummary: {
      ...updated.ConnectionFunctionSummary,
      LastModifiedTime: expect.any(Date),
    },
    ETag: updated.ETag,
  });
  expect(
    after.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  ).toBeGreaterThan(
    updated.ConnectionFunctionSummary.LastModifiedTime.getTime(),
  );
  const code = await cloudfront.getConnectionFunction({ Identifier: Id });
  expect(text(code.ConnectionFunctionCode)).toBe(DENY);
  expect(code.ETag).toBe(updated.ETag);
});
