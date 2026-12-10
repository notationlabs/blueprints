import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda, name, region, withoutMetadata } from "../helpers.ts";
import {
  accountId,
  expectEntry,
  noPolicy,
  resources,
  statements,
} from "./helpers.ts";

const { createFunction } = resources();

const notFound = (message: string) => ({
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 404,
  message,
});

test("RemovePermission removes only that statement at once; removing it again is ResourceNotFoundException 404 'Statement {sid} is not found in resource policy.'", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-remove");
  for (const StatementId of ["keep", "drop"]) {
    await lambda.addPermission({
      FunctionName: FunctionName!,
      StatementId,
      Action: "lambda:InvokeFunction",
      Principal: account,
    });
  }

  const output = await lambda.removePermission({
    FunctionName: FunctionName!,
    StatementId: "drop",
  });
  expect(withoutMetadata(output)).toEqual({});
  expect((await statements(FunctionName!)).map((s) => s.Sid)).toEqual(["keep"]);

  const error = await failure(
    lambda.removePermission({
      FunctionName: FunctionName!,
      StatementId: "drop",
    }),
  );
  expect(error.message).toBe("Statement drop is not found in resource policy.");
  expectEntry(
    error,
    AwsNotFoundError,
    notFound("Statement {StatementId} is not found in resource policy."),
  );
});

test("GetPolicy of a function that never had a statement, and after its last statement is removed, is ResourceNotFoundException 404 'The resource you requested does not exist.'; RemovePermission then is 'No policy is associated with the given resource.'", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-remove-last");
  expectEntry(
    await failure(lambda.getPolicy({ FunctionName: FunctionName! })),
    AwsNotFoundError,
    noPolicy,
  );
  await lambda.addPermission({
    FunctionName: FunctionName!,
    StatementId: "only",
    Action: "lambda:InvokeFunction",
    Principal: account,
  });
  await lambda.removePermission({
    FunctionName: FunctionName!,
    StatementId: "only",
  });

  expectEntry(
    await failure(lambda.getPolicy({ FunctionName: FunctionName! })),
    AwsNotFoundError,
    noPolicy,
  );
  expectEntry(
    await failure(
      lambda.removePermission({
        FunctionName: FunctionName!,
        StatementId: "only",
      }),
    ),
    AwsNotFoundError,
    notFound("No policy is associated with the given resource."),
  );
});

test("on a function that doesn't exist, AddPermission is 'Function not found: {arn}', GetPolicy 'The resource you requested does not exist.', and RemovePermission 'No policy found for: {arn}', each ResourceNotFoundException 404", async () => {
  const account = await accountId();
  const FunctionName = name("perm-missing");
  const arn = `arn:aws:lambda:${region}:${account}:function:${FunctionName}`;

  const added = await failure(
    lambda.addPermission({
      FunctionName,
      StatementId: "x",
      Action: "lambda:InvokeFunction",
      Principal: account,
    }),
  );
  expect(added.message).toBe(`Function not found: ${arn}`);
  // AddPermission names the function that the permission is added to, so a
  // missing function is a value in the request rather than a missing
  // permission.
  expectEntry(added, AwsInvalidInputError, {
    ...notFound("Function not found: {arn}"),
    kind: "invalid input",
  });

  expectEntry(
    await failure(lambda.getPolicy({ FunctionName })),
    AwsNotFoundError,
    noPolicy,
  );

  const removed = await failure(
    lambda.removePermission({ FunctionName, StatementId: "x" }),
  );
  expect(removed.message).toBe(`No policy found for: ${arn}`);
  expectEntry(
    removed,
    AwsNotFoundError,
    notFound("No policy found for: {arn}"),
  );
});
