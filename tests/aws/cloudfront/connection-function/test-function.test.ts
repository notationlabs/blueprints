import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  CONNECTION,
  DENY,
  bytes,
  cloudfront,
  connectionFunctions,
  failure,
  withoutMetadata,
} from "./helpers.ts";

const fn = connectionFunctions();

test("TestConnectionFunction runs the DEVELOPMENT copy on the connection object and answers its output, logs, compute utilization and the copy's summary", async () => {
  const created = await fn({ ConnectionFunctionCode: bytes(DENY) });
  const { Id } = created.ConnectionFunctionSummary;
  const described = await cloudfront.describeConnectionFunction({
    Identifier: Id,
  });
  const run = async (ConnectionObject: Uint8Array) =>
    withoutMetadata(
      await cloudfront.testConnectionFunction({
        Id,
        IfMatch: created.ETag,
        ConnectionObject,
      }),
    );
  const tested = await run(CONNECTION);
  expect(tested).toEqual({
    ConnectionFunctionTestResult: {
      ConnectionFunctionSummary: described.ConnectionFunctionSummary,
      ComputeUtilization: expect.stringMatching(/^\d+$/),
      ConnectionFunctionExecutionLogs: ["ip 203.0.113.42"],
      ConnectionFunctionErrorMessage: "",
      ConnectionFunctionOutput: expect.any(String),
    },
  });
  expect(
    JSON.parse(tested.ConnectionFunctionTestResult!.ConnectionFunctionOutput!),
  ).toEqual({ connectionStatus: "DENIED", customLogData: "" });

  // A connection object without clientIp runs with a test value.
  const empty = await run(bytes("{}"));
  expect(
    empty.ConnectionFunctionTestResult!.ConnectionFunctionExecutionLogs,
  ).toEqual(["ip 127.0.0.1"]);
});

test("TestConnectionFunction answers a function that throws with ConnectionFunctionErrorMessage, and refuses a connection object that isn't JSON with InvalidArgument", async () => {
  const throws = await fn({
    ConnectionFunctionCode: bytes(
      "function connectionHandler(connection) { throw new Error('boom'); }",
    ),
  });
  const tested = await cloudfront.testConnectionFunction({
    Id: throws.ConnectionFunctionSummary.Id,
    IfMatch: throws.ETag,
    ConnectionObject: CONNECTION,
  });
  const result = tested.ConnectionFunctionTestResult!;
  expect(result.ConnectionFunctionErrorMessage).toBe(
    "The Connection function associated with the CloudFront distribution is invalid or could not run. Error: boom",
  );
  // The output has no connectionStatus.
  expect(JSON.parse(result.ConnectionFunctionOutput!)).toEqual({
    customLogData: "",
  });

  const created = await fn();
  expectError(
    await failure(
      cloudfront.testConnectionFunction({
        Id: created.ConnectionFunctionSummary.Id,
        IfMatch: created.ETag,
        ConnectionObject: bytes("not json"),
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message:
        "The test connection object isn't valid. Verify your input and invoke the function again.",
    },
  );
});
