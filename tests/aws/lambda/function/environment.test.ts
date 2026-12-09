import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, lambda, roles, waitReady } from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;
let FunctionName: string;

beforeAll(async () => {
  Role = await role("environment");
  FunctionName = (await createFunction("environment", Role)).FunctionName!;
}, 120_000);

const update = async (Environment: unknown) => {
  await waitReady(FunctionName);
  await lambda.updateFunctionConfiguration({
    FunctionName,
    Environment,
  } as never);
  return waitReady(FunctionName);
};

test("UpdateFunctionConfiguration with Environment replaces the whole map, `Environment: {}` leaves it unchanged, and `Variables: {}` removes it so that the read has no Environment", async () => {
  expect(
    (await update({ Variables: { ONE: "1", TWO: "2" } })).Environment,
  ).toEqual({
    Variables: { ONE: "1", TWO: "2" },
  });
  expect(
    (await lambda.getFunction({ FunctionName })).Configuration!.Environment,
  ).toEqual({ Variables: { ONE: "1", TWO: "2" } });

  // TWO is left out, so it is removed.
  expect(
    (await update({ Variables: { ONE: "uno", THREE: "3" } })).Environment,
  ).toEqual({
    Variables: { ONE: "uno", THREE: "3" },
  });

  // An Environment without Variables changes nothing.
  expect((await update({})).Environment).toEqual({
    Variables: { ONE: "uno", THREE: "3" },
  });

  const cleared = await update({ Variables: {} });
  expect(cleared).not.toHaveProperty("Environment");
  expect(
    (await lambda.getFunction({ FunctionName })).Configuration,
  ).not.toHaveProperty("Environment");
});

test("variables over 4 KB in total are refused by CreateFunction and UpdateFunctionConfiguration, with the size measured", async () => {
  // The key and value come to 2 + 4097 bytes, and Lambda measures 4106.
  const Environment = { Variables: { KA: "x".repeat(4097) } };
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Lambda was unable to configure your environment variables because the environment variables you have provided exceeded the 4KB limit. Measured size: {size} bytes",
  };
  const created = await refusedCreate(
    Role,
    { Environment },
    createFunction.track,
  );
  expectError(created, AwsInvalidInputError, entry);
  expect(created.message).toMatch(/Measured size: 4106 bytes$/);
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({ FunctionName, Environment }),
    ),
    AwsInvalidInputError,
    entry,
  );
});

test("a reserved key such as AWS_REGION is refused by CreateFunction and UpdateFunctionConfiguration, naming the key", async () => {
  const Environment = { Variables: { AWS_REGION: "x", OTHER: "y" } };
  const entry = {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Lambda was unable to configure your environment variables because the environment variables you have provided contains reserved keys that are currently not supported for modification. Reserved keys used in this request: {keys}",
  };
  const created = await refusedCreate(
    Role,
    { Environment },
    createFunction.track,
  );
  expectError(created, AwsInvalidInputError, entry);
  expect(created.message).toMatch(
    /Reserved keys used in this request: AWS_REGION$/,
  );
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({ FunctionName, Environment }),
    ),
    AwsInvalidInputError,
    entry,
  );
});

test("a key that isn't a letter then one or more letters, digits or underscores is refused, so a key of one character is refused", async () => {
  const entry = {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message:
      "1 validation error detected: Value at 'environment.variables' failed to satisfy constraint: Map keys must satisfy constraint: [Member must satisfy regular expression pattern: [a-zA-Z]([a-zA-Z0-9_])+]",
  };
  for (const key of ["A", "a-b", "1AB", "_AB"]) {
    const Environment = { Variables: { [key]: "x" } };
    expectError(
      await refusedCreate(Role, { Environment }, createFunction.track),
      AwsInvalidInputError,
      entry,
    );
    await waitReady(FunctionName);
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({ FunctionName, Environment }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
});
