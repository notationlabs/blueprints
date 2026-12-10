import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  CreateKeyCommand,
  KMSClient,
  ScheduleKeyDeletionCommand,
} from "@aws-sdk/client-kms";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  region,
  roles,
  sdk,
  waitReady,
} from "../helpers.ts";
import { identity, cleanups } from "./helpers-resources.ts";

const kms = new KMSClient({ region });
// Registered before `functions()`, so that the functions are deleted first.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

// Creates a symmetric customer managed key, and schedules its deletion after
// the file's tests. Its policy gives the account and the caller full access,
// so the caller doesn't need an IAM policy for the key, but when `denyEncrypt`
// is set, denies the caller kms:Encrypt.
async function createKey(denyEncrypt = false): Promise<string> {
  const { account, arn } = await identity();
  const statements: object[] = [
    {
      Effect: "Allow",
      Principal: { AWS: [`arn:aws:iam::${account}:root`, arn] },
      Action: "kms:*",
      Resource: "*",
    },
  ];
  if (denyEncrypt) {
    statements.push({
      Effect: "Deny",
      Principal: { AWS: arn },
      Action: "kms:Encrypt",
      Resource: "*",
    });
  }
  const { KeyMetadata } = await kms.send(
    new CreateKeyCommand({
      Description: "blueprints aws/lambda/function test",
      Policy: JSON.stringify({ Version: "2012-10-17", Statement: statements }),
    }),
  );
  cleanup(() =>
    kms.send(
      new ScheduleKeyDeletionCommand({
        KeyId: KeyMetadata!.KeyId,
        PendingWindowInDays: 7,
      }),
    ),
  );
  return KeyMetadata!.Arn!;
}

const Environment = { Variables: { GREETING: "hello" } };

// KMS may not yet know a new role, which Lambda names as the grantee of the
// grant it creates for the key, some seconds after Lambda can assume it. Until
// it does, CreateFunction with a key and environment variables is refused
// with InvalidParameterValueException '... the KMS key is invalid for
// CreateGrant. ... KMS Exception: InvalidArnException KMS Message: ARN does
// not refer to a valid principal: <the role's session>'. This retries for up
// to a minute while it is.
async function createWithKey(
  label: string,
  Role: string,
  input: Parameters<typeof createFunction>[2],
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await createFunction(label, Role, input);
    } catch (error) {
      if (
        attempt < 20 &&
        error instanceof AwsInvalidInputError &&
        error.message.includes("ARN does not refer to a valid principal")
      ) {
        await sleep(3000);
        continue;
      }
      throw error;
    }
  }
}

test("KMSKeyArn, a customer managed key, is returned by CreateFunction and read back, the function runs, and UpdateFunctionConfiguration with KMSKeyArn '' removes the key KMSKeyArn", async () => {
  const key = await createKey();
  const Role = await role("kms");
  const created = await createWithKey("kms", Role, {
    KMSKeyArn: key,
    Environment,
  });
  expect(created.KMSKeyArn).toBe(key);
  const FunctionName = created.FunctionName!;
  expect((await waitReady(FunctionName)).KMSKeyArn).toBe(key);
  const invoked = await sdk.invoke({ FunctionName });
  expect(invoked.StatusCode).toBe(200);
  expect(invoked.FunctionError).toBeUndefined();
  await lambda.updateFunctionConfiguration({ FunctionName, KMSKeyArn: "" });
  const after = await waitReady(FunctionName);
  expect(after).not.toHaveProperty("KMSKeyArn");
  expect(after.Environment).toEqual(Environment);
});

test("CreateFunction with environment variables and a key that the caller may not encrypt with is refused with AccessDeniedException (403)", async () => {
  const key = await createKey(true);
  const Role = await role("kms-denied");
  const error = await failure(
    createWithKey("kms-denied", Role, { KMSKeyArn: key, Environment }),
  );
  expectError(error, AwsPermissionError, {
    kind: "permission",
    code: "AccessDeniedException",
    status: 403,
    message:
      "Lambda was unable to encrypt your environment variables because the KMS access was denied. Please check your KMS permissions. KMS Exception: AccessDeniedException KMS Message: {message}",
  });
});

test("a KMSKeyArn of a key that doesn't exist is accepted, and the function becomes Active, without environment variables, but refused with InvalidParameterValueException (400) with them", async () => {
  const { account } = await identity();
  const key = `arn:aws:kms:${region}:${account}:key/${randomUUID()}`;
  const Role = await role("kms-missing");
  const created = await createFunction("kms-missing", Role, { KMSKeyArn: key });
  expect(created.KMSKeyArn).toBe(key);
  const config = await waitReady(created.FunctionName!);
  expect(config.State).toBe("Active");
  expect(config.KMSKeyArn).toBe(key);

  const error = await failure(
    createFunction("kms-missing", Role, { KMSKeyArn: key, Environment }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message:
      "Lambda was unable to encrypt your environment variables because the KMS key was not found. Please check your KMS key settings. KMS Exception: NotFoundException KMS Message: Key '{key}' does not exist",
  });
  expect(error.message).toContain(`Key '${key}' does not exist`);
});
