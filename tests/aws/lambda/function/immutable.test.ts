import { expect, test } from "vitest";
import {
  functions,
  lambda,
  nodeZip,
  roles,
  waitReady,
  zip,
} from "../helpers.ts";

const role = roles();
const createFunction = functions();

test("FunctionArn stays the same when UpdateFunctionConfiguration, UpdateFunctionCode, with Publish too, and the calls that set concurrency, recursion, runtime management and tags change the function", async () => {
  const created = await createFunction("immutable", await role("immutable"));
  const { FunctionArn } = created;
  const FunctionName = created.FunctionName!;
  const otherRole = await role("immutable-other");
  await waitReady(FunctionName);

  const settled = async () => {
    const config = await waitReady(FunctionName);
    expect(config.FunctionArn).toBe(FunctionArn);
    const { Configuration } = await lambda.getFunction({ FunctionName });
    expect(Configuration!.FunctionArn).toBe(FunctionArn);
    return config;
  };

  const changes = {
    Runtime: "nodejs24.x",
    Handler: "other.handler",
    Description: "changed",
    Timeout: 10,
    MemorySize: 256,
    Environment: { Variables: { NAME: "1" } },
    EphemeralStorage: { Size: 1024 },
    LoggingConfig: { LogFormat: "JSON" },
  } as const;
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    ...changes,
  });
  expect(updated.FunctionArn).toBe(FunctionArn);
  expect(await settled()).toMatchObject(changes);

  // Lambda can't assume a new role for some seconds.
  await expect
    .poll(
      () =>
        lambda
          .updateFunctionConfiguration({ FunctionName, Role: otherRole })
          .then((answer) => answer.Role),
      { timeout: 60_000, interval: 3000 },
    )
    .toBe(otherRole);
  expect((await settled()).Role).toBe(otherRole);

  const code = await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: nodeZip("second"),
    Architectures: ["arm64"],
  });
  expect(code.FunctionArn).toBe(FunctionArn);
  expect((await settled()).Architectures).toEqual(["arm64"]);

  // UpdateFunctionCode with Publish answers the new version.
  await lambda.updateFunctionCode({
    FunctionName,
    ZipFile: zip({ "other.mjs": "export const handler = async () => 3;\n" }),
    Publish: true,
  });
  await settled();

  await lambda.putFunctionConcurrency({
    FunctionName,
    ReservedConcurrentExecutions: 1,
  });
  await settled();
  await lambda.deleteFunctionConcurrency({ FunctionName });
  await lambda.putFunctionRecursionConfig({
    FunctionName,
    RecursiveLoop: "Allow",
  });
  await settled();
  await lambda.putRuntimeManagementConfig({
    FunctionName,
    UpdateRuntimeOn: "FunctionUpdate",
  });
  await settled();

  const Resource = FunctionArn!;
  await lambda.tagResource({ Resource, Tags: { a: "1" } });
  await settled();
  await lambda.untagResource({ Resource, TagKeys: ["a"] });
  await settled();
});
