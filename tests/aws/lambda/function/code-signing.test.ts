import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  nodeZip,
  region,
  roles,
  sdk,
  waitReady,
  withoutMetadata,
} from "../helpers.ts";
import { cleanups, identity } from "./helpers-resources.ts";

// Registered before `functions()`, so that the functions are deleted first:
// Lambda refuses to delete a code signing configuration that a function uses.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

// Creates a code signing configuration, deleted after the file's tests. The
// tests' user may not create a signing profile, so it allows a profile version
// that doesn't exist, which Lambda accepts. No zip in these tests is signed.
async function createConfig(policy: "Warn" | "Enforce"): Promise<string> {
  const { account } = await identity();
  const profile = name("profile").replace(/-/g, "_");
  const { CodeSigningConfig } = await sdk.createCodeSigningConfig({
    AllowedPublishers: {
      SigningProfileVersionArns: [
        `arn:aws:signer:${region}:${account}:/signing-profiles/${profile}/abcdefghij`,
      ],
    },
    CodeSigningPolicies: { UntrustedArtifactOnDeployment: policy },
  });
  const arn = CodeSigningConfig!.CodeSigningConfigArn!;
  cleanup(() => sdk.deleteCodeSigningConfig({ CodeSigningConfigArn: arn }));
  return arn;
}

const verificationFailed = {
  kind: "invalid input",
  code: "CodeVerificationFailedException",
  status: 400,
  message:
    "Lambda cannot deploy the function. The function or layer might be signed using a signature that the client is not configured to accept. Check the provided signature for {function}.",
};

test("GetFunctionCodeSigningConfig returns CodeSigningConfigArn and FunctionName after PutFunctionCodeSigningConfig, and neither key before it or after DeleteFunctionCodeSigningConfig, which accepts a function without a configuration", async () => {
  const config = await createConfig("Warn");
  const Role = await role("csc");
  const { FunctionName } = await createFunction("csc", Role);
  await waitReady(FunctionName!);
  const get = async () =>
    withoutMetadata(
      await lambda.getFunctionCodeSigningConfig({
        FunctionName: FunctionName!,
      }),
    );
  expect(await get()).toEqual({});
  const put = await lambda.putFunctionCodeSigningConfig({
    FunctionName: FunctionName!,
    CodeSigningConfigArn: config,
  });
  const attached = { CodeSigningConfigArn: config, FunctionName };
  expect(withoutMetadata(put)).toEqual(attached);
  expect(await get()).toEqual(attached);
  await lambda.deleteFunctionCodeSigningConfig({ FunctionName: FunctionName! });
  expect(await get()).toEqual({});
  await lambda.deleteFunctionCodeSigningConfig({ FunctionName: FunctionName! });
  expect(await get()).toEqual({});
});

test("an unsigned zip is accepted by CreateFunction and UpdateFunctionCode with a configuration whose policy is Warn, and refused by both with CodeVerificationFailedException (400) when it is Enforce", async () => {
  const warn = await createConfig("Warn");
  const enforce = await createConfig("Enforce");
  const Role = await role("csc-policy");
  const created = await createFunction("csc-warn", Role, {
    CodeSigningConfigArn: warn,
  });
  const FunctionName = created.FunctionName!;
  await waitReady(FunctionName);
  await lambda.updateFunctionCode({ FunctionName, ZipFile: nodeZip("warn") });
  await waitReady(FunctionName);

  const refused = await failure(
    createFunction("csc-enforce", Role, { CodeSigningConfigArn: enforce }),
  );
  expectError(refused, AwsInvalidInputError, verificationFailed);
  expect(refused.message).toMatch(/for bp-csc-enforce-[0-9a-f]{8}\.$/);

  await lambda.putFunctionCodeSigningConfig({
    FunctionName,
    CodeSigningConfigArn: enforce,
  });
  const { CodeSha256 } = await lambda.getFunctionConfiguration({
    FunctionName,
  });
  const updateRefused = await failure(
    lambda.updateFunctionCode({ FunctionName, ZipFile: nodeZip("enforce") }),
  );
  expectError(updateRefused, AwsInvalidInputError, verificationFailed);
  // UpdateFunctionCode's message names the function by its ARN.
  expect(updateRefused.message).toContain(`for ${created.FunctionArn}.`);
  expect(
    (await lambda.getFunctionConfiguration({ FunctionName })).CodeSha256,
  ).toBe(CodeSha256);
});

test("a code signing configuration that doesn't exist is refused by CreateFunction and PutFunctionCodeSigningConfig with CodeSigningConfigNotFoundException (404)", async () => {
  const { account } = await identity();
  const missing = `arn:aws:lambda:${region}:${account}:code-signing-config:csc-0123456789abcdef0`;
  const entry = {
    kind: "invalid input",
    code: "CodeSigningConfigNotFoundException",
    status: 404,
    message: `The code signing configuration cannot be found. Check that the provided configuration is not deleted: ${missing}.`,
  };
  const Role = await role("csc-missing");
  expectError(
    await failure(
      createFunction("csc-missing", Role, { CodeSigningConfigArn: missing }),
    ),
    AwsInvalidInputError,
    entry,
  );
  const { FunctionName } = await createFunction("csc-missing", Role);
  expectError(
    await failure(
      lambda.putFunctionCodeSigningConfig({
        FunctionName: FunctionName!,
        CodeSigningConfigArn: missing,
      }),
    ),
    AwsInvalidInputError,
    entry,
  );
});

test("GetFunctionCodeSigningConfig, PutFunctionCodeSigningConfig and DeleteFunctionCodeSigningConfig refuse a function that doesn't exist with ResourceNotFoundException (404) 'Function not found: <arn>'", async () => {
  const { account } = await identity();
  const FunctionName = `arn:aws:lambda:${region}:${account}:function:${name("missing")}`;
  const config = await createConfig("Warn");
  const entry = {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: `Function not found: ${FunctionName}`,
  };
  for (const call of [
    () => lambda.getFunctionCodeSigningConfig({ FunctionName }),
    () =>
      lambda.putFunctionCodeSigningConfig({
        FunctionName,
        CodeSigningConfigArn: config,
      }),
    () => lambda.deleteFunctionCodeSigningConfig({ FunctionName }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, entry);
  }
});
