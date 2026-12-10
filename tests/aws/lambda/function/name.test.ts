import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type CreateFunctionInput,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  HANDLER,
  lambda,
  nodeZip,
  roles,
  RUNTIME,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("name"));

// A name of `length` characters that no other run uses.
const nameOf = (length: number) =>
  `bp-name-${randomBytes(4).toString("hex")}`.padEnd(length, "x");

// The input of CreateFunction of a function that must not be created.
const input = (FunctionName: string, Role: string): CreateFunctionInput => ({
  FunctionName,
  Role,
  Runtime: RUNTIME,
  Handler: HANDLER,
  Code: { ZipFile: nodeZip() },
});

const tooLong = {
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message:
    "1 validation error detected: Value '{FunctionName}' at 'functionName' failed to satisfy constraint: Member must have length less than or equal to 64",
};

const badPattern = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message:
    "1 validation error detected: Value '{FunctionName}' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
};

test("a name of 64 characters is accepted", async () => {
  const name = nameOf(64);
  expect(name).toHaveLength(64);
  const created = await createFunction("name", await getRole(), {
    FunctionName: name,
  });
  expect(created.FunctionName).toBe(name);
});

test("a name of 65 characters is refused with InvalidParameterValueException 400 '1 validation error detected: Value '{FunctionName}' at 'functionName' failed to satisfy constraint: Member must have length less than or equal to 64', and no function is created", async () => {
  const name = nameOf(65);
  createFunction.track(name);
  const error = await failure(
    lambda.createFunction(input(name, await getRole())),
  );
  expectError(error, AwsInvalidInputError, tooLong);
  expect(error.message).toContain(`Value '${name}' at 'functionName'`);
  expect(
    (await failure(lambda.getFunction({ FunctionName: name.slice(0, 64) })))
      .code,
  ).toBe("ResourceNotFoundException");
});

test("a name with a space or a dot is refused with ValidationException 400 '1 validation error detected: Value '{FunctionName}' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: ...'", async () => {
  const Role = await getRole();
  for (const name of [
    `bp name ${randomBytes(4).toString("hex")}`,
    `bp.name.${randomBytes(4).toString("hex")}`,
  ]) {
    // Not tracked: DeleteFunction refuses a name with a space too, so the
    // cleanup can't name it, and no function of either name can exist.
    const error = await failure(lambda.createFunction(input(name, Role)));
    expect(error.code).toBe("ValidationException");
    expect(error.status).toBe(400);
    expect(error.message).toBe(
      `1 validation error detected: Value '${name}' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: (arn:(aws[a-zA-Z-]*)?:lambda:)?((eusc-)?[a-z]{2}((-gov)|(-iso([a-z]?)))?-[a-z]+-\\d{1}:)?(\\d{12}:)?(function:)?([a-zA-Z0-9-_]+)(:(\\$LATEST|[a-zA-Z0-9-_]+))?`,
    );
    expectError(error, AwsInvalidInputError, badPattern);
  }
});

test("a name that differs only in case is a distinct function, with its own ARN", async () => {
  const Role = await getRole();
  const lower = nameOf(30).toLowerCase();
  const upper = lower.toUpperCase();
  const a = await createFunction("name", Role, { FunctionName: lower });
  const b = await createFunction("name", Role, { FunctionName: upper });
  expect(b.FunctionName).toBe(upper);
  expect(b.FunctionArn).not.toBe(a.FunctionArn);
  expect(b.FunctionArn!.endsWith(`:function:${upper}`)).toBe(true);
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName: lower }))
      .FunctionArn,
  ).toBe(a.FunctionArn);
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName: upper }))
      .FunctionArn,
  ).toBe(b.FunctionArn);
});

test("GetFunction reads a function by its name, its ARN, or the partial ARN {account}:function:{name}", async () => {
  const created = await createFunction("name", await getRole());
  const name = created.FunctionName!;
  const arn = created.FunctionArn!;
  const account = arn.split(":")[4];
  for (const FunctionName of [name, arn, `${account}:function:${name}`]) {
    const { Configuration } = await lambda.getFunction({ FunctionName });
    expect(Configuration!.FunctionName).toBe(name);
    expect(Configuration!.FunctionArn).toBe(arn);
  }
});
