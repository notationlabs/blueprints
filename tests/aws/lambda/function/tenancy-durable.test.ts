import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, lambda, roles, waitReady } from "../helpers.ts";
import { refusedCreate } from "./helpers-config.ts";

const role = roles();
const createFunction = functions();
let Role: string;

// The first function waits until Lambda can assume the new role, so that
// the refusals below are for the values and not for the role.
beforeAll(async () => {
  Role = await role("tenancy-durable");
  await createFunction("tenancy-durable-first", Role);
}, 120_000);

// The refusal names the account and Region, so it is a restriction of the
// account, not of the value.
test("CreateFunction with DurableConfig on nodejs22.x reads it back, with a Timeout of the ExecutionTimeout up to 900 and LoggingConfig JSON at INFO by default", async () => {
  const created = await createFunction("durable", Role, {
    DurableConfig: { RetentionPeriodInDays: 10, ExecutionTimeout: 120 },
  });
  const FunctionName = created.FunctionName!;
  expect(created.DurableConfig).toEqual({
    RetentionPeriodInDays: 10,
    ExecutionTimeout: 120,
  });
  expect(created.Timeout).toBe(120);
  expect(created.LoggingConfig).toEqual({
    LogFormat: "JSON",
    ApplicationLogLevel: "INFO",
    SystemLogLevel: "INFO",
    LogGroup: `/aws/lambda/${FunctionName}`,
  });
  expect((await waitReady(FunctionName)).DurableConfig).toEqual({
    RetentionPeriodInDays: 10,
    ExecutionTimeout: 120,
  });

  const longest = await createFunction("durable-longest", Role, {
    DurableConfig: { RetentionPeriodInDays: 90, ExecutionTimeout: 31622400 },
  });
  expect(longest.DurableConfig).toEqual({
    RetentionPeriodInDays: 90,
    ExecutionTimeout: 31622400,
  });
  expect(longest.Timeout).toBe(900);

  const given = await createFunction("durable-timeout", Role, {
    DurableConfig: { RetentionPeriodInDays: 1, ExecutionTimeout: 5 },
    Timeout: 10,
  });
  expect(given.Timeout).toBe(10);
});

test("CreateFunction with a DurableConfig without ExecutionTimeout is refused, and one without RetentionPeriodInDays gets a default", async () => {
  expectError(
    await refusedCreate(
      Role,
      { DurableConfig: { RetentionPeriodInDays: 10 } },
      createFunction.track,
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "You cannot create a function with a durable configuration without an executionTimeout",
    },
  );
  const created = await createFunction("durable-retention", Role, {
    DurableConfig: { ExecutionTimeout: 60 },
  });
  expect(created.DurableConfig).toEqual({
    RetentionPeriodInDays: 14,
    ExecutionTimeout: 60,
  });
});

test("UpdateFunctionConfiguration changes the members of DurableConfig that it sends and leaves the others, and can't add a DurableConfig to a function created without one", async () => {
  const FunctionName = (
    await createFunction("durable-update", Role, {
      DurableConfig: { RetentionPeriodInDays: 10, ExecutionTimeout: 120 },
    })
  ).FunctionName!;
  const update = async (DurableConfig: object) => {
    await waitReady(FunctionName);
    await lambda.updateFunctionConfiguration({ FunctionName, DurableConfig });
    return waitReady(FunctionName);
  };
  const both = await update({
    RetentionPeriodInDays: 20,
    ExecutionTimeout: 300,
  });
  expect(both.DurableConfig).toEqual({
    RetentionPeriodInDays: 20,
    ExecutionTimeout: 300,
  });
  // Timeout doesn't follow ExecutionTimeout after create.
  expect(both.Timeout).toBe(120);
  expect((await update({ RetentionPeriodInDays: 30 })).DurableConfig).toEqual({
    RetentionPeriodInDays: 30,
    ExecutionTimeout: 300,
  });
  expect((await update({ ExecutionTimeout: 600 })).DurableConfig).toEqual({
    RetentionPeriodInDays: 30,
    ExecutionTimeout: 600,
  });
  // An empty DurableConfig changes nothing, so it can't be removed this way.
  expect((await update({})).DurableConfig).toEqual({
    RetentionPeriodInDays: 30,
    ExecutionTimeout: 600,
  });

  const plain = (await createFunction("durable-plain", Role)).FunctionName!;
  await waitReady(plain);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({
        FunctionName: plain,
        DurableConfig: { RetentionPeriodInDays: 10, ExecutionTimeout: 60 },
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "You cannot add a durable configuration to a function that was originally created with no durable configuration",
    },
  );
  expect(
    await lambda.getFunctionConfiguration({ FunctionName: plain }),
  ).not.toHaveProperty("DurableConfig");
});

test("RetentionPeriodInDays 0 and 91, and ExecutionTimeout 0 and 31622401, are refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  const FunctionName = (
    await createFunction("durable-range", Role, {
      DurableConfig: { RetentionPeriodInDays: 10, ExecutionTimeout: 60 },
    })
  ).FunctionName!;
  const refusal = (
    value: number,
    field: string,
    relation: string,
    limit: number,
  ) => ({
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message: `1 validation error detected: Value '${value}' at 'durableConfig.${field}' failed to satisfy constraint: Member must have value ${relation} ${limit}`,
  });
  for (const [DurableConfig, entry] of [
    [
      { RetentionPeriodInDays: 0, ExecutionTimeout: 60 },
      refusal(0, "retentionPeriodInDays", "greater than or equal to", 1),
    ],
    [
      { RetentionPeriodInDays: 91, ExecutionTimeout: 60 },
      refusal(91, "retentionPeriodInDays", "less than or equal to", 90),
    ],
    [
      { RetentionPeriodInDays: 10, ExecutionTimeout: 0 },
      refusal(0, "executionTimeout", "greater than or equal to", 1),
    ],
    [
      { RetentionPeriodInDays: 10, ExecutionTimeout: 31622401 },
      refusal(31622401, "executionTimeout", "less than or equal to", 31622400),
    ],
  ] as const) {
    expectError(
      await refusedCreate(Role, { DurableConfig }, createFunction.track),
      AwsInvalidInputError,
      entry,
    );
    await waitReady(FunctionName);
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({ FunctionName, DurableConfig }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect((await waitReady(FunctionName)).DurableConfig).toEqual({
    RetentionPeriodInDays: 10,
    ExecutionTimeout: 60,
  });
});
