import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/lambda/index.ts";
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

// The entry for CreateFunction of a name in use.
const alreadyExists = {
  kind: "already exists",
  code: "ResourceConflictException",
  status: 409,
  message: "Function already exist: {FunctionName}",
};

test("CreateFunction with the name of an existing function, with the same input or a different one, is refused with ResourceConflictException 409 'Function already exist: {FunctionName}', and changes nothing", async () => {
  const Role = await role("exists");
  const created = await createFunction("exists", Role);
  const name = created.FunctionName!;
  const before = await waitReady(name);

  const same = await failure(
    lambda.createFunction({
      FunctionName: name,
      Role,
      Runtime: RUNTIME,
      Handler: HANDLER,
      Code: { ZipFile: nodeZip() },
    }),
  );
  expect(same.code).toBe("ResourceConflictException");
  expect(same.status).toBe(409);
  expect(same.message).toBe(`Function already exist: ${name}`);

  const different = await failure(
    lambda.createFunction({
      FunctionName: name,
      Role,
      Runtime: "python3.13",
      Handler: "main.handler",
      Code: { ZipFile: nodeZip("other") },
      Description: "other",
      Timeout: 10,
    }),
  );
  expect(different.code).toBe("ResourceConflictException");
  expect(different.status).toBe(409);
  expect(different.message).toBe(`Function already exist: ${name}`);

  expect(
    withoutMetadata(
      await lambda.getFunctionConfiguration({ FunctionName: name }),
    ),
  ).toEqual(withoutMetadata(before));

  expectError(same, AwsAlreadyExistsError, alreadyExists);
  expectError(different, AwsAlreadyExistsError, alreadyExists);
});
