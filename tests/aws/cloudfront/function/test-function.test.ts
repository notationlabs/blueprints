import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  bytes,
  cloudfront,
  event,
  failure,
  functions,
  malformed,
  noSuchFunction,
  withoutMetadata,
} from "./helpers.ts";

const fn = functions();

test("TestFunction runs the DEVELOPMENT copy on the event object and answers the copy's summary, its output as JSON, its log lines, its compute utilization and an empty FunctionErrorMessage", async () => {
  const created = await fn({
    FunctionCode: bytes(
      "function handler(event) { console.log('seen ' + event.request.uri); return event.request; }",
    ),
  });
  const { Name } = created.FunctionSummary!;
  const { TestResult } = await cloudfront.testFunction({
    Name,
    IfMatch: created.ETag,
    EventObject: event,
  });
  const described = withoutMetadata(
    await cloudfront.describeFunction({ Name }),
  );
  expect(TestResult!.FunctionSummary).toEqual(described.FunctionSummary);
  expect(JSON.parse(TestResult!.FunctionOutput!)).toEqual({
    request: {
      method: "GET",
      uri: "/",
      querystring: {},
      headers: {},
      cookies: {},
    },
  });
  expect(TestResult!.FunctionExecutionLogs).toEqual(["seen /"]);
  expect(TestResult!.FunctionErrorMessage).toBe("");
  expect(Number(TestResult!.ComputeUtilization)).toBeGreaterThanOrEqual(0);
  expect(Number(TestResult!.ComputeUtilization)).toBeLessThanOrEqual(100);
});

test("TestFunction answers a function that throws with its error in FunctionErrorMessage and FunctionOutput `{}`, keeping the lines logged before the throw", async () => {
  const created = await fn({
    FunctionCode: bytes(
      "function handler(event) { console.log('before'); throw new Error('boom'); }",
    ),
  });
  const { TestResult } = await cloudfront.testFunction({
    Name: created.FunctionSummary!.Name,
    IfMatch: created.ETag,
    EventObject: event,
  });
  expect(TestResult!.FunctionErrorMessage).toBe(
    "The CloudFront function associated with the CloudFront distribution is invalid or could not run. Error: boom",
  );
  expect(TestResult!.FunctionOutput).toBe("{}");
  expect(TestResult!.FunctionExecutionLogs).toEqual(["before"]);
});

test("TestFunction refuses an event object that isn't JSON with TestFunctionFailed 500, no event object with MalformedXML, and Stage LIVE of an unpublished function with NoSuchFunctionExists", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  const IfMatch = created.ETag;
  expectError(
    await failure(
      cloudfront.testFunction({
        Name,
        IfMatch,
        EventObject: bytes("not json"),
      }),
    ),
    AwsError,
    {
      kind: "unknown",
      code: "TestFunctionFailed",
      status: 500,
      message: "The test returned an unexpected result.",
    },
  );
  expectError(
    await failure(cloudfront.testFunction({ Name, IfMatch } as never)),
    AwsInvalidInputError,
    {
      ...malformed,
      message:
        "1 validation error detected: Value at 'eventObject' failed to satisfy constraint: Member must not be null",
    },
  );
  expectError(
    await failure(
      cloudfront.testFunction({
        Name,
        IfMatch,
        Stage: "LIVE",
        EventObject: event,
      }),
    ),
    AwsNotFoundError,
    noSuchFunction,
  );
});
