import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/lambda/index.ts";
import { failure, lambda } from "../helpers.ts";
import { accountId, expectEntry, resources, statements } from "./helpers.ts";

const { createFunction } = resources();

test("AddPermission with a StatementId that the policy has is ResourceConflictException 409 'The statement id ({sid}) provided already exists. ...', with the same input and with another, and the statement is unchanged; there is no call that changes a statement", async () => {
  const account = await accountId();
  const { FunctionName } = await createFunction("perm-duplicate");
  const input = {
    FunctionName: FunctionName!,
    StatementId: "dup",
    Action: "lambda:InvokeFunction",
    Principal: account,
  };
  const { Statement } = await lambda.addPermission(input);
  const before = await lambda.getPolicy({ FunctionName: FunctionName! });

  for (const again of [
    input,
    { ...input, Action: "lambda:GetFunction", Principal: "s3.amazonaws.com" },
  ]) {
    const error = await failure(lambda.addPermission(again));
    expect(error.message).toBe(
      "The statement id (dup) provided already exists. Please provide a new statement id, or remove the existing statement.",
    );
    expectEntry(error, AwsAlreadyExistsError, {
      kind: "already exists",
      code: "ResourceConflictException",
      status: 409,
      message:
        "The statement id ({StatementId}) provided already exists. Please provide a new statement id, or remove the existing statement.",
    });
  }

  const after = await lambda.getPolicy({ FunctionName: FunctionName! });
  expect(after.Policy).toBe(before.Policy);
  expect(after.RevisionId).toBe(before.RevisionId);
  expect(await statements(FunctionName!)).toEqual([JSON.parse(Statement)]);
});
