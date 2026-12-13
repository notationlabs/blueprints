import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  bytes,
  cloudfront,
  code,
  event,
  failure,
  functionInput,
  functions,
  malformed,
  text,
} from "./helpers.ts";

const fn = functions();

// Code of `size` bytes that passes the request on.
const sized = (size: number) => {
  const body = "function handler(event) { return event.request; }\n//";
  return bytes(body + "x".repeat(size - body.length));
};

test("FunctionCode of 10,240 bytes is accepted; 10,241 bytes is refused with FunctionSizeLimitExceeded 413 by CreateFunction and UpdateFunction, and more than 40,960 with MalformedXML", async () => {
  const created = await fn({ FunctionCode: sized(10_240) });
  const { Name } = created.FunctionSummary!;
  expect((await cloudfront.getFunction({ Name })).FunctionCode!.length).toBe(
    10_240,
  );
  for (const [size, entry] of [
    [
      10_241,
      {
        kind: "invalid input",
        code: "FunctionSizeLimitExceeded",
        status: 413,
        message: "UnknownError",
      },
    ],
    [
      40_961,
      {
        ...malformed,
        message:
          "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length less than or equal to 40960",
      },
    ],
  ] as const) {
    const input = functionInput({ FunctionCode: sized(size) });
    fn.track(input.Name);
    for (const call of [
      () => cloudfront.createFunction(input),
      () =>
        cloudfront.updateFunction({
          Name,
          IfMatch: created.ETag,
          FunctionConfig: created.FunctionSummary!.FunctionConfig,
          FunctionCode: sized(size),
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, entry);
    }
  }
});

test("CreateFunction and UpdateFunction refuse a missing or empty FunctionCode with MalformedXML", async () => {
  const created = await fn();
  const { Name, FunctionConfig } = created.FunctionSummary!;
  for (const [FunctionCode, message] of [
    [
      undefined,
      "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must not be null",
    ],
    [
      bytes(""),
      "1 validation error detected: Value at 'functionCode' failed to satisfy constraint: Member must have length greater than or equal to 1",
    ],
  ] as const) {
    const input = functionInput({ FunctionCode: FunctionCode as never });
    fn.track(input.Name);
    for (const call of [
      () => cloudfront.createFunction(input),
      () =>
        cloudfront.updateFunction({
          Name,
          IfMatch: created.ETag,
          FunctionConfig,
          FunctionCode: FunctionCode as never,
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, {
        ...malformed,
        message,
      });
    }
  }
});

test("CreateFunction, UpdateFunction and PublishFunction accept code that doesn't compile, and TestFunction answers the SyntaxError in FunctionErrorMessage", async () => {
  const broken = bytes("function handler(event) { return ");
  const created = await fn({ FunctionCode: broken });
  const { Name, FunctionConfig } = created.FunctionSummary!;
  expect(text((await cloudfront.getFunction({ Name })).FunctionCode)).toBe(
    text(broken),
  );
  const fixed = await cloudfront.updateFunction({
    Name,
    IfMatch: created.ETag,
    FunctionConfig,
    FunctionCode: code(),
  });
  const updated = await cloudfront.updateFunction({
    Name,
    IfMatch: fixed.ETag,
    FunctionConfig,
    FunctionCode: broken,
  });
  const { TestResult } = await cloudfront.testFunction({
    Name,
    IfMatch: updated.ETag,
    EventObject: event,
  });
  expect(TestResult!.FunctionErrorMessage).toBe(
    "The CloudFront function associated with the CloudFront distribution is invalid or could not run. SyntaxError: Unexpected end of input in 1",
  );
  const published = await cloudfront.publishFunction({
    Name,
    IfMatch: updated.ETag,
  });
  expect(published.FunctionSummary!.FunctionMetadata!.Stage).toBe("LIVE");
  expect(
    text((await cloudfront.getFunction({ Name, Stage: "LIVE" })).FunctionCode),
  ).toBe(text(broken));
});
