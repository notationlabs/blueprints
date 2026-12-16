import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  ALLOW,
  CONNECTION,
  bytes,
  cloudfront,
  config,
  connectionFunctions,
  failure,
} from "./helpers.ts";

const fn = connectionFunctions();

test("Each call of a deleted connection function is refused with EntityNotFound 404", async () => {
  const created = await fn();
  const { Id, Name, ConnectionFunctionArn } = created.ConnectionFunctionSummary;
  const { ETag: IfMatch } = created;
  await fn.destroy(Id);
  const body = {
    ConnectionFunctionConfig: config(),
    ConnectionFunctionCode: bytes(ALLOW),
  };
  const calls = [
    ...[Id, Name, ConnectionFunctionArn].flatMap((Identifier) => [
      () => cloudfront.describeConnectionFunction({ Identifier }),
      () => cloudfront.getConnectionFunction({ Identifier }),
    ]),
    () => cloudfront.updateConnectionFunction({ Id, IfMatch, ...body }),
    () => cloudfront.deleteConnectionFunction({ Id, IfMatch }),
    () => cloudfront.publishConnectionFunction({ Id, IfMatch }),
    () =>
      cloudfront.testConnectionFunction({
        Id,
        IfMatch,
        ConnectionObject: CONNECTION,
      }),
  ];
  for (const call of calls) {
    expectError(await failure(call()), AwsNotFoundError, {
      kind: "not found",
      code: "EntityNotFound",
      status: 404,
      message: "The specified connection function does not exist.",
    });
  }
});

test("UpdateConnectionFunction, DeleteConnectionFunction, PublishConnectionFunction and TestConnectionFunction refuse the function's Name in Id with InvalidArgument", async () => {
  const created = await fn();
  const { Id, Name } = created.ConnectionFunctionSummary;
  const { ETag: IfMatch } = created;
  for (const call of [
    () =>
      cloudfront.updateConnectionFunction({
        Id: Name,
        IfMatch,
        ConnectionFunctionConfig: config("changed"),
        ConnectionFunctionCode: bytes(ALLOW),
      }),
    () => cloudfront.publishConnectionFunction({ Id: Name, IfMatch }),
    () =>
      cloudfront.testConnectionFunction({
        Id: Name,
        IfMatch,
        ConnectionObject: CONNECTION,
      }),
    () => cloudfront.deleteConnectionFunction({ Id: Name, IfMatch }),
  ]) {
    expectError(await failure(call()), AwsInvalidInputError, {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "Invalid parameter received. identifier",
    });
  }
  const after = await cloudfront.describeConnectionFunction({ Identifier: Id });
  expect(after.ETag).toBe(IfMatch);
  expect(after.ConnectionFunctionSummary.Status).toBe("UNPUBLISHED");
});
