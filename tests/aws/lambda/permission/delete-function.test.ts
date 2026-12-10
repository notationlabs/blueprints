import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/lambda/index.ts";
import { destroyFunction, failure, lambda } from "../helpers.ts";
import { accountId, expectEntry, noPolicy, resources } from "./helpers.ts";

const { createFunction } = resources();

test("deleting a function deletes its policy: a new function with the same name has no policy", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-delete");
  const F = FunctionName!;
  await lambda.addPermission({
    FunctionName: F,
    StatementId: "before",
    Action: "lambda:InvokeFunction",
    Principal: account,
  });
  expect(
    JSON.parse((await lambda.getPolicy({ FunctionName: F })).Policy).Statement,
  ).toHaveLength(1);

  await destroyFunction(F);
  await createFunction("perm-delete", F);

  expectEntry(
    await failure(lambda.getPolicy({ FunctionName: F })),
    AwsNotFoundError,
    noPolicy,
  );
});
