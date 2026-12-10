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
  Role = await role("settings");
  await createFunction("settings-first", Role);
}, 120_000);

// Lambda checks a value's range with a ValidationException.
const below = (field: string, min: number) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message: `1 validation error detected: Value '{value}' at '${field}' failed to satisfy constraint: Member must have value greater than or equal to ${min}`,
});

const tooLong = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message:
    "1 validation error detected: Value '{value}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 256",
};

test("a Description of 256 characters is accepted and one of 257 refused by CreateFunction and UpdateFunctionConfiguration, and an empty Description unsets it", async () => {
  const created = await createFunction("description", Role, {
    Description: "d".repeat(256),
  });
  const FunctionName = created.FunctionName!;
  expect(created.Description).toBe("d".repeat(256));

  expectError(
    await refusedCreate(
      Role,
      { Description: "d".repeat(257) },
      createFunction.track,
    ),
    AwsInvalidInputError,
    tooLong,
  );
  await waitReady(FunctionName);
  expectError(
    await failure(
      lambda.updateFunctionConfiguration({
        FunctionName,
        Description: "e".repeat(257),
      }),
    ),
    AwsInvalidInputError,
    tooLong,
  );
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).Description,
  ).toBe("d".repeat(256));

  await lambda.updateFunctionConfiguration({ FunctionName, Description: "" });
  // Lambda answers an unset Description as "", the same as a function
  // created without one.
  expect((await waitReady(FunctionName)).Description).toBe("");
});

test("Timeout 1 and 1800 are accepted, so is 901 above the documented 900, and 0 and 1801 are refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  const created = await createFunction("timeout", Role, { Timeout: 1 });
  const FunctionName = created.FunctionName!;
  expect(created.Timeout).toBe(1);
  for (const Timeout of [901, 1800]) {
    await waitReady(FunctionName);
    await lambda.updateFunctionConfiguration({ FunctionName, Timeout });
    expect((await waitReady(FunctionName)).Timeout).toBe(Timeout);
  }

  const above = {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message:
      "Value '{value}' at 'timeout' failed to satisfy constraint: Member must have value less than or equal to 1800",
  };
  for (const [Timeout, entry] of [
    [0, below("timeout", 1)],
    [1801, above],
    [5400, above],
  ] as const) {
    expectError(
      await refusedCreate(Role, { Timeout }, createFunction.track),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({ FunctionName, Timeout }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).Timeout,
  ).toBe(1800);
});

// The documented maximum is 10240 MB, but an account's limit can be lower:
// this account's is 3008, which Lambda gives in its message.
test("MemorySize 128 and the account's maximum of 3008 are accepted, and 127, 3009 and 10240 are refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  const created = await createFunction("memory", Role, { MemorySize: 128 });
  const FunctionName = created.FunctionName!;
  expect(created.MemorySize).toBe(128);
  await waitReady(FunctionName);
  await lambda.updateFunctionConfiguration({ FunctionName, MemorySize: 3008 });
  expect((await waitReady(FunctionName)).MemorySize).toBe(3008);

  const above = {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message:
      "'MemorySize' value failed to satisfy constraint: Member must have value less than or equal to 3008",
  };
  for (const [MemorySize, entry] of [
    [127, below("memorySize", 128)],
    [3009, above],
    [10240, above],
  ] as const) {
    expectError(
      await refusedCreate(Role, { MemorySize }, createFunction.track),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({ FunctionName, MemorySize }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).MemorySize,
  ).toBe(3008);
});

test("EphemeralStorage.Size 512 and 10240 are accepted, and 511 and 10241 are refused by CreateFunction and UpdateFunctionConfiguration", async () => {
  const created = await createFunction("ephemeral", Role, {
    EphemeralStorage: { Size: 10240 },
  });
  const FunctionName = created.FunctionName!;
  expect(created.EphemeralStorage).toEqual({ Size: 10240 });
  await waitReady(FunctionName);
  await lambda.updateFunctionConfiguration({
    FunctionName,
    EphemeralStorage: { Size: 512 },
  });
  expect((await waitReady(FunctionName)).EphemeralStorage).toEqual({
    Size: 512,
  });

  const above = {
    kind: "invalid input",
    code: "ValidationException",
    status: 400,
    message:
      "'EphemeralStorage.Size' value failed to satisfy constraint: Member must have value less than or equal to 10240",
  };
  for (const [Size, entry] of [
    [511, below("ephemeralStorage.size", 512)],
    [10241, above],
  ] as const) {
    expectError(
      await refusedCreate(
        Role,
        { EphemeralStorage: { Size } },
        createFunction.track,
      ),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(
        lambda.updateFunctionConfiguration({
          FunctionName,
          EphemeralStorage: { Size },
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).EphemeralStorage,
  ).toEqual({ Size: 512 });
});

test("UpdateFunctionConfiguration with only Timeout leaves Description, MemorySize and Environment unchanged", async () => {
  const created = await createFunction("omitted", Role, {
    Description: "kept",
    MemorySize: 256,
    Environment: { Variables: { KEPT: "yes" } },
  });
  const FunctionName = created.FunctionName!;
  await waitReady(FunctionName);
  await lambda.updateFunctionConfiguration({ FunctionName, Timeout: 30 });
  const read = await waitReady(FunctionName);
  expect(read.Timeout).toBe(30);
  expect(read.Description).toBe("kept");
  expect(read.MemorySize).toBe(256);
  expect(read.Environment).toEqual({ Variables: { KEPT: "yes" } });
});
