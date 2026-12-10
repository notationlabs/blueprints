import { STS } from "@aws-sdk/client-sts";
import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, name, nodeZip, region } from "../helpers.ts";

// No function is created: each call names a function that no run uses.
const entry = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 404,
  message: "Function not found: {FunctionArn}",
};

let account: Promise<string> | undefined;
const arnOf = async (FunctionName: string) => {
  account ??= new STS({ region })
    .getCallerIdentity({})
    .then(({ Account }) => Account!);
  return `arn:aws:lambda:${region}:${await account}:function:${FunctionName}`;
};

const calls: Record<string, (FunctionName: string) => Promise<unknown>> = {
  GetFunction: (FunctionName) => lambda.getFunction({ FunctionName }),
  GetFunctionConfiguration: (FunctionName) =>
    lambda.getFunctionConfiguration({ FunctionName }),
  UpdateFunctionConfiguration: (FunctionName) =>
    lambda.updateFunctionConfiguration({ FunctionName, Description: "x" }),
  UpdateFunctionCode: (FunctionName) =>
    lambda.updateFunctionCode({ FunctionName, ZipFile: nodeZip() }),
  DeleteFunction: (FunctionName) => lambda.deleteFunction({ FunctionName }),
  ListTags: async (FunctionName) =>
    lambda.listTags({ Resource: await arnOf(FunctionName) }),
  TagResource: async (FunctionName) =>
    lambda.tagResource({
      Resource: await arnOf(FunctionName),
      Tags: { a: "1" },
    }),
  GetRuntimeManagementConfig: (FunctionName) =>
    lambda.getRuntimeManagementConfig({ FunctionName }),
  GetFunctionCodeSigningConfig: (FunctionName) =>
    lambda.getFunctionCodeSigningConfig({ FunctionName }),
};

// The blueprint cites each test by its name, so each call has a test whose
// name is written out.
async function refusesMissingFunction(call: keyof typeof calls) {
  const FunctionName = name("not-found");
  const error = await failure(calls[call](FunctionName));
  expectError(error, AwsNotFoundError, entry);
  // The message names the function's full ARN, even when the call named it
  // by its name.
  expect(error.message).toBe(
    `Function not found: ${await arnOf(FunctionName)}`,
  );
  expect(error.call).toBe(call);
}

test("GetFunction of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("GetFunction"));
test("GetFunctionConfiguration of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("GetFunctionConfiguration"));
test("UpdateFunctionConfiguration of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("UpdateFunctionConfiguration"));
test("UpdateFunctionCode of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("UpdateFunctionCode"));
test("DeleteFunction of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("DeleteFunction"));
test("ListTags of the ARN of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("ListTags"));
test("TagResource of the ARN of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("TagResource"));
test("GetRuntimeManagementConfig of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("GetRuntimeManagementConfig"));
test("GetFunctionCodeSigningConfig of a function that doesn't exist is refused with ResourceNotFoundException 404 'Function not found: {FunctionArn}'", () =>
  refusesMissingFunction("GetFunctionCodeSigningConfig"));

test("GetFunctionRecursionConfig of a function that doesn't exist is refused with ResourceNotFoundException 404 'The resource you requested does not exist.', which doesn't name the function", async () => {
  const error = await failure(
    lambda.getFunctionRecursionConfig({ FunctionName: name("not-found") }),
  );
  expectError(error, AwsNotFoundError, {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: "The resource you requested does not exist.",
  });
});

test("GetFunction by the ARN of a function that doesn't exist is refused with the same ResourceNotFoundException 404 'Function not found: {FunctionArn}'", async () => {
  const FunctionName = name("not-found");
  const arn = await arnOf(FunctionName);
  const error = await failure(lambda.getFunction({ FunctionName: arn }));
  expectError(error, AwsNotFoundError, entry);
  expect(error.message).toBe(`Function not found: ${arn}`);
});
