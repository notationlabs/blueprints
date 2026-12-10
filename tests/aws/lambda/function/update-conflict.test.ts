import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  nodeZip,
  roles,
  waitReady,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();
let rolePromise: Promise<string> | undefined;
const getRole = () => (rolePromise ??= role("update-conflict"));

const pending = {
  kind: "retry",
  code: "ResourceConflictException",
  status: 409,
  message:
    "The operation cannot be performed at this time. The resource {FunctionArn} is currently in the following state: 'Pending'. StateReasonCode: 'Creating'",
};

const inProgress = {
  kind: "retry",
  code: "ResourceConflictException",
  status: 409,
  message:
    "The operation cannot be performed at this time. An update is in progress for resource: {FunctionArn}",
};

test("UpdateFunctionConfiguration and UpdateFunctionCode of a function that is still Pending are refused with ResourceConflictException 409 'The operation cannot be performed at this time. The resource {FunctionArn} is currently in the following state: 'Pending'. StateReasonCode: 'Creating'', and change nothing", async () => {
  const created = await createFunction("update-pending", await getRole());
  const name = created.FunctionName!;
  const message = `The operation cannot be performed at this time. The resource ${created.FunctionArn} is currently in the following state: 'Pending'. StateReasonCode: 'Creating'`;

  const config = await failure(
    lambda.updateFunctionConfiguration({
      FunctionName: name,
      Description: "x",
    }),
  );
  expectError(config, AwsUnavailableError, pending);
  expect(config.message).toBe(message);

  const code = await failure(
    lambda.updateFunctionCode({ FunctionName: name, ZipFile: nodeZip("x") }),
  );
  expectError(code, AwsUnavailableError, pending);
  expect(code.message).toBe(message);

  const after = await waitReady(name);
  expect(after.Description).toBe("");
  expect(after.CodeSha256).toBe(created.CodeSha256);
});

test("UpdateFunctionConfiguration answers with the new value and LastUpdateStatus InProgress, a read right after shows the new value, and the status becomes Successful", async () => {
  const created = await createFunction("update-status", await getRole());
  const name = created.FunctionName!;
  await waitReady(name);

  const updated = await lambda.updateFunctionConfiguration({
    FunctionName: name,
    Description: "new",
    Timeout: 10,
  });
  expect(updated.Description).toBe("new");
  expect(updated.Timeout).toBe(10);
  expect(updated.State).toBe("Active");
  expect(updated.LastUpdateStatus).toBe("InProgress");
  // The reason of an update reads as if the function were being created.
  expect(updated.LastUpdateStatusReason).toBe("The function is being created.");
  expect(updated.LastUpdateStatusReasonCode).toBe("Creating");

  const read = await lambda.getFunctionConfiguration({ FunctionName: name });
  expect(read.Description).toBe("new");
  expect(read.Timeout).toBe(10);

  const start = Date.now();
  let config = read;
  while (config.LastUpdateStatus === "InProgress") {
    expect(Date.now() - start).toBeLessThan(60_000);
    await sleep(500);
    config = await lambda.getFunctionConfiguration({ FunctionName: name });
  }
  expect(config.LastUpdateStatus).toBe("Successful");
  expect(config.LastUpdateStatusReason).toBeUndefined();
  expect(config.LastUpdateStatusReasonCode).toBeUndefined();
});

test("UpdateFunctionConfiguration or UpdateFunctionCode while an update is InProgress is refused with ResourceConflictException 409 'The operation cannot be performed at this time. An update is in progress for resource: {FunctionArn}', and changes nothing", async () => {
  const created = await createFunction("update-in-progress", await getRole());
  const name = created.FunctionName!;
  await waitReady(name);
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName: name,
    Description: "first",
  });
  expect(updated.LastUpdateStatus).toBe("InProgress");
  const message = `The operation cannot be performed at this time. An update is in progress for resource: ${created.FunctionArn}`;

  const config = await failure(
    lambda.updateFunctionConfiguration({
      FunctionName: name,
      Description: "second",
    }),
  );
  expectError(config, AwsUnavailableError, inProgress);
  expect(config.message).toBe(message);

  const code = await failure(
    lambda.updateFunctionCode({ FunctionName: name, ZipFile: nodeZip("x") }),
  );
  expectError(code, AwsUnavailableError, inProgress);
  expect(code.message).toBe(message);

  const after = await waitReady(name);
  expect(after.Description).toBe("first");
  expect(after.CodeSha256).toBe(created.CodeSha256);
});

test("UpdateFunctionCode answers with the new CodeSha256 and LastUpdateStatus InProgress, and a read right after shows the new CodeSha256", async () => {
  const created = await createFunction("update-code", await getRole());
  const name = created.FunctionName!;
  await waitReady(name);
  const updated = await lambda.updateFunctionCode({
    FunctionName: name,
    ZipFile: nodeZip("new"),
  });
  expect(updated.CodeSha256).not.toBe(created.CodeSha256);
  expect(updated.LastUpdateStatus).toBe("InProgress");
  const read = await lambda.getFunctionConfiguration({ FunctionName: name });
  expect(read.CodeSha256).toBe(updated.CodeSha256);
  const after = await waitReady(name);
  expect(after.LastUpdateStatus).toBe("Successful");
  expect(after.CodeSha256).toBe(updated.CodeSha256);
});
