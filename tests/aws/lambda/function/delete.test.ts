import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  HANDLER,
  lambda,
  nodeZip,
  roles,
  RUNTIME,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("delete"));

const notFound = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 404,
  message: "Function not found: {FunctionArn}",
};

test("DeleteFunction of an Active function answers with StatusCode 204, GetFunction right after is refused with ResourceNotFoundException 404, and a second DeleteFunction is refused with ResourceNotFoundException 404", async () => {
  const created = await createFunction("delete", await getRole());
  const name = created.FunctionName!;
  await waitReady(name);

  // The SDK sets StatusCode to the answer's HTTP status; the answer has no
  // body.
  expect(
    withoutMetadata(await lambda.deleteFunction({ FunctionName: name })),
  ).toEqual({ StatusCode: 204 });

  const read = await failure(lambda.getFunction({ FunctionName: name }));
  expectError(read, AwsNotFoundError, notFound);
  expect(read.message).toBe(`Function not found: ${created.FunctionArn}`);

  const again = await failure(lambda.deleteFunction({ FunctionName: name }));
  expectError(again, AwsNotFoundError, notFound);
  expect(again.message).toBe(`Function not found: ${created.FunctionArn}`);
});

test("DeleteFunction of a function that is still Pending, right after CreateFunction, is accepted, and the function is gone at once", async () => {
  const created = await createFunction("delete-pending", await getRole());
  const name = created.FunctionName!;
  expect(created.State).toBe("Pending");
  // The function is still Pending when DeleteFunction is sent.
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName: name })).State,
  ).toBe("Pending");

  await lambda.deleteFunction({ FunctionName: name });

  expectError(
    await failure(lambda.getFunctionConfiguration({ FunctionName: name })),
    AwsNotFoundError,
    notFound,
  );
});

test("the name of a deleted function can be used again at once, by a new function with a new RevisionId and the new input", async () => {
  const Role = await getRole();
  const first = await createFunction("delete-reuse", Role);
  const name = first.FunctionName!;
  await waitReady(name);
  await lambda.deleteFunction({ FunctionName: name });

  const second = await lambda.createFunction({
    FunctionName: name,
    Role,
    Runtime: RUNTIME,
    Handler: HANDLER,
    Code: { ZipFile: nodeZip("second") },
    Description: "second",
  });
  expect(second.State).toBe("Pending");
  expect(second.FunctionArn).toBe(first.FunctionArn);
  expect(second.RevisionId).not.toBe(first.RevisionId);
  expect(second.CodeSha256).not.toBe(first.CodeSha256);
  expect(second.Description).toBe("second");
});
