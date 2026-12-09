import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda } from "../helpers.ts";
import {
  accountId,
  expectEntry,
  resources,
  statements,
  validation,
} from "./helpers.ts";

const { createFunction } = resources();

let account: string;
let FunctionName: string;

beforeAll(async () => {
  account = await accountId();
  FunctionName = (await createFunction("perm-sid")).FunctionName!;
}, 120_000);

const add = (StatementId: string) =>
  lambda.addPermission({
    FunctionName,
    StatementId,
    Action: "lambda:InvokeFunction",
    Principal: account,
  });

test("a StatementId of 100 characters is accepted; of 101 is ValidationException 400 'Member must have length less than or equal to 100'", async () => {
  await add("a".repeat(100));
  expect((await statements(FunctionName)).map((s) => s.Sid)).toContain(
    "a".repeat(100),
  );

  const error = await failure(add("b".repeat(101)));
  expect(error.message).toBe(
    `1 validation error detected: Value '${"b".repeat(101)}' at 'statementId' failed to satisfy constraint: Member must have length less than or equal to 100`,
  );
  expectEntry(
    error,
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must have length less than or equal to 100",
    ),
  );
});

test("AddPermission refuses a StatementId with a space or a dot with ValidationException 400 for the pattern ([a-zA-Z0-9-_]+)", async () => {
  for (const StatementId of ["a b", "a.b"]) {
    const error = await failure(add(StatementId));
    expect(error.message).toBe(
      `1 validation error detected: Value '${StatementId}' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_]+)`,
    );
    expectEntry(
      error,
      AwsInvalidInputError,
      validation(
        "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_]+)",
      ),
    );
  }
});

test("RemovePermission takes a StatementId with a dot and answers 'Statement a.b is not found in resource policy.', and refuses a space for the pattern ([a-zA-Z0-9-_.]+)", async () => {
  await add("present");

  expectEntry(
    await failure(
      lambda.removePermission({ FunctionName, StatementId: "a.b" }),
    ),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Statement a.b is not found in resource policy.",
    },
  );

  const error = await failure(
    lambda.removePermission({ FunctionName, StatementId: "a b" }),
  );
  expect(error.message).toBe(
    "1 validation error detected: Value 'a b' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_.]+)",
  );
  expectEntry(
    error,
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_.]+)",
    ),
  );
});
