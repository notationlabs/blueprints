import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  CONNECTION,
  DENY,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

test("UpdateConnectionFunction, DeleteConnectionFunction, PublishConnectionFunction and TestConnectionFunction with an earlier ETag are refused with PreconditionFailed 412, with an ETag that was never the function's with InvalidIfMatchVersion, and without IfMatch with MalformedXML, and the function is unchanged", async () => {
  const created = await fn({ ConnectionFunctionConfig: config("first") });
  const { Id } = created.ConnectionFunctionSummary;
  const updated = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: created.ETag,
    ConnectionFunctionConfig: config("second"),
    ConnectionFunctionCode: bytes(DENY),
  });
  const before = withoutMetadata(
    await cloudfront.describeConnectionFunction({ Identifier: Id }),
  );
  const calls = (IfMatch: string | undefined) => [
    () =>
      cloudfront.updateConnectionFunction({
        Id,
        IfMatch,
        ConnectionFunctionConfig: config("third"),
        ConnectionFunctionCode: bytes(DENY),
      } as never),
    () => cloudfront.deleteConnectionFunction({ Id, IfMatch } as never),
    () => cloudfront.publishConnectionFunction({ Id, IfMatch } as never),
    () =>
      cloudfront.testConnectionFunction({
        Id,
        IfMatch,
        ConnectionObject: CONNECTION,
      } as never),
  ];
  for (const call of calls(created.ETag)) {
    expectError(await failure(call()), AwsPreconditionError, {
      kind: "refused",
      code: "PreconditionFailed",
      status: 412,
      message:
        "Your request is missing requirements for this operation. Update your request and try again.",
    });
  }
  for (const call of calls("EWRONG")) {
    expectError(await failure(call()), AwsInvalidInputError, {
      kind: "invalid input",
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    });
  }
  for (const call of calls(undefined)) {
    expectError(await failure(call()), AwsInvalidInputError, {
      kind: "invalid input",
      code: "MalformedXML",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    });
  }
  expect(
    withoutMetadata(
      await cloudfront.describeConnectionFunction({ Identifier: Id }),
    ),
  ).toEqual(before);
  expect(before.ETag).toBe(updated.ETag);
  expect(before.ConnectionFunctionSummary.Status).toBe("UNPUBLISHED");
});

test("Every new connection function has the same ETag, and each update gives a new one, even when it restores the earlier content", async () => {
  const first = await fn({ ConnectionFunctionConfig: config("same") });
  const second = await fn({
    ConnectionFunctionConfig: config("other"),
    ConnectionFunctionCode: bytes(DENY),
  });
  expect(first.ETag).toBe(second.ETag);
  const { Id } = first.ConnectionFunctionSummary;
  const changed = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: first.ETag,
    ConnectionFunctionConfig: config("changed"),
    ConnectionFunctionCode: bytes(DENY),
  });
  const restored = await cloudfront.updateConnectionFunction({
    Id,
    IfMatch: changed.ETag,
    ConnectionFunctionConfig: config("same"),
    ConnectionFunctionCode:
      first.ConnectionFunctionSummary &&
      bytes("function connectionHandler(connection) { connection.allow(); }"),
  });
  expect(new Set([first.ETag, changed.ETag, restored.ETag]).size).toBe(3);
  // A second function's updates take the same sequence of ETags.
  const other = await cloudfront.updateConnectionFunction({
    Id: second.ConnectionFunctionSummary.Id,
    IfMatch: second.ETag,
    ConnectionFunctionConfig: config("again"),
    ConnectionFunctionCode: bytes(DENY),
  });
  expect(other.ETag).toBe(changed.ETag);
});
