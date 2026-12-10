import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure } from "../helpers.ts";
import { badRequest } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await create("stage-vars")).ApiId!;
});

const VALUE_MESSAGE =
  "Invalid stage variable value: {value}.  Please use values with alphanumeric characters and the symbols ' ', -', '.', '_', ':', '/', '?', '&', '=', and ','.";

test("UpdateStage adds the variables it is given and keeps the others, removes a variable whose value is '', and changes nothing with {}", async () => {
  await apigw.createStage({
    ApiId,
    StageName: "merge",
    StageVariables: { a: "1", b: "2" },
  });
  let answer = await apigw.updateStage({
    ApiId,
    StageName: "merge",
    StageVariables: { b: "two", c: "3" },
  });
  expect(answer.StageVariables).toEqual({ a: "1", b: "two", c: "3" });
  answer = await apigw.updateStage({
    ApiId,
    StageName: "merge",
    StageVariables: { a: "" },
  });
  expect(answer.StageVariables).toEqual({ b: "two", c: "3" });
  answer = await apigw.updateStage({
    ApiId,
    StageName: "merge",
    StageVariables: {},
  });
  expect(answer.StageVariables).toEqual({ b: "two", c: "3" });
  const read = await apigw.getStage({ ApiId, StageName: "merge" });
  expect(read.StageVariables).toEqual({ b: "two", c: "3" });
});

test("a value with a space, and the symbols - . _ ~ : / ? # & = , is accepted", async () => {
  const value = "a b-._~:/?#&=,";
  const answer = await apigw.createStage({
    ApiId,
    StageName: "symbols",
    StageVariables: { v: value },
  });
  expect(answer.StageVariables).toEqual({ v: value });
});

test("on CreateStage, an empty value, and a value with '<', '$' or a quote, are BadRequestException 400 'Invalid stage variable value: ...'", async () => {
  for (const value of ["", "a<b", "a$b", "a'b"]) {
    expectError(
      await failure(
        apigw.createStage({
          ApiId,
          StageName: "badvalue",
          StageVariables: { v: value },
        }),
      ),
      AwsInvalidInputError,
      badRequest(VALUE_MESSAGE),
    );
  }
});

test("a name with '-' is BadRequestException 400 'Invalid stage variable name: a-b.  Please use names with only word characters.'", async () => {
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "badname",
        StageVariables: { "a-b": "x" },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid stage variable name: a-b.  Please use names with only word characters.",
    ),
  );
});

test("a name of 64 characters and a value of 512 are accepted; a name of 65 or a value of 513 is BadRequestException 400 '... is too long.  The maximum length is ...'", async () => {
  const longest = await apigw.createStage({
    ApiId,
    StageName: "longest",
    StageVariables: { ["k".repeat(64)]: "v".repeat(512) },
  });
  expect(longest.StageVariables).toEqual({
    ["k".repeat(64)]: "v".repeat(512),
  });
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "longname",
        StageVariables: { ["k".repeat(65)]: "v" },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "The stage variable key '{name}' is too long.  The maximum length is 64.",
    ),
  );
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "longvalue",
        StageVariables: { k: "v".repeat(513) },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "The stage variable value '{value}' is too long.  The maximum length is 512.",
    ),
  );
});

test("100 variables are accepted; 101 are BadRequestException 400 'Too many stage variables defined.  Limit is 100.', on CreateStage and on an UpdateStage that would make 101", async () => {
  const hundred: Record<string, string> = {};
  for (let i = 0; i < 100; i++) hundred[`v${i}`] = "x";
  await apigw.createStage({
    ApiId,
    StageName: "hundred",
    StageVariables: hundred,
  });
  const tooMany = badRequest(
    "Too many stage variables defined.  Limit is 100.",
  );
  expectError(
    await failure(
      apigw.updateStage({
        ApiId,
        StageName: "hundred",
        StageVariables: { v100: "x" },
      }),
    ),
    AwsInvalidInputError,
    tooMany,
  );
  expectError(
    await failure(
      apigw.createStage({
        ApiId,
        StageName: "toomany",
        StageVariables: { ...hundred, v100: "x" },
      }),
    ),
    AwsInvalidInputError,
    tooMany,
  );
  const read = await apigw.getStage({ ApiId, StageName: "hundred" });
  expect(Object.keys(read.StageVariables!)).toHaveLength(100);
});
