import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  code,
  failure,
  functionInput,
  functions,
  malformed,
} from "./helpers.ts";

const fn = functions();

const nullMessage = (member: string) =>
  `1 validation error detected: Value null at '${member}' failed to satisfy constraint: Member must not be null`;

test("CreateFunction and UpdateFunction without FunctionConfig, its Comment or its Runtime are refused with MalformedXML that the member must not be null", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  for (const [FunctionConfig, member] of [
    [undefined, "functionConfig"],
    [{ Runtime: "cloudfront-js-2.0" }, "functionConfig.comment"],
    [{ Comment: "c" }, "functionConfig.runtime"],
  ] as const) {
    const input = functionInput({ FunctionConfig: FunctionConfig as never });
    fn.track(input.Name);
    for (const call of [
      () => cloudfront.createFunction(input),
      () =>
        cloudfront.updateFunction({
          Name,
          IfMatch: created.ETag,
          FunctionConfig: FunctionConfig as never,
          FunctionCode: code(),
        }),
    ]) {
      expectError(await failure(call()), AwsInvalidInputError, {
        ...malformed,
        message: nullMessage(member),
      });
    }
  }
});

test("CreateFunction and UpdateFunction refuse a Runtime other than cloudfront-js-1.0 and cloudfront-js-2.0 with MalformedXML", async () => {
  const created = await fn();
  const { Name } = created.FunctionSummary!;
  const FunctionConfig = {
    Comment: "c",
    Runtime: "cloudfront-js-3.0" as never,
  };
  const input = functionInput({ FunctionConfig });
  fn.track(input.Name);
  for (const call of [
    () => cloudfront.createFunction(input),
    () =>
      cloudfront.updateFunction({
        Name,
        IfMatch: created.ETag,
        FunctionConfig,
        FunctionCode: code(),
      }),
  ]) {
    expectError(await failure(call()), AwsInvalidInputError, {
      ...malformed,
      message:
        "1 validation error detected: Value 'cloudfront-js-3.0' at 'functionConfig.runtime' failed to satisfy constraint: Member must satisfy enum value set: [cloudfront-js-1.0, cloudfront-js-2.0]",
    });
  }
});

test("a Comment of 128 characters is accepted, and 129 is refused by CreateFunction and UpdateFunction with InvalidArgument", async () => {
  const created = await fn({
    FunctionConfig: { Comment: "x".repeat(128), Runtime: "cloudfront-js-2.0" },
  });
  const { Name } = created.FunctionSummary!;
  expect(created.FunctionSummary!.FunctionConfig!.Comment).toBe(
    "x".repeat(128),
  );
  const FunctionConfig = {
    Comment: "x".repeat(129),
    Runtime: "cloudfront-js-2.0",
  } as const;
  const input = functionInput({ FunctionConfig });
  fn.track(input.Name);
  for (const call of [
    () => cloudfront.createFunction(input),
    () =>
      cloudfront.updateFunction({
        Name,
        IfMatch: created.ETag,
        FunctionConfig,
        FunctionCode: code(),
      }),
  ]) {
    expectError(await failure(call()), AwsInvalidInputError, {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    });
  }
});

test("UpdateFunction sets the Comment, including to an empty string, and changes the Runtime both ways", async () => {
  const created = await fn({
    FunctionConfig: { Comment: "first", Runtime: "cloudfront-js-2.0" },
  });
  const { Name } = created.FunctionSummary!;
  let ETag = created.ETag;
  for (const FunctionConfig of [
    { Comment: "", Runtime: "cloudfront-js-1.0" },
    { Comment: "second", Runtime: "cloudfront-js-2.0" },
  ] as const) {
    const updated = await cloudfront.updateFunction({
      Name,
      IfMatch: ETag,
      FunctionConfig,
      FunctionCode: code(),
    });
    ETag = updated.ETag;
    expect(updated.FunctionSummary!.FunctionConfig).toEqual(FunctionConfig);
    expect(
      (await cloudfront.describeFunction({ Name })).FunctionSummary!
        .FunctionConfig,
    ).toEqual(FunctionConfig);
  }
});
