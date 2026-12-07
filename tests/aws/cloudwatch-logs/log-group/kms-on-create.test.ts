import { afterAll, beforeAll, expect, test } from "vitest";
import type { KeyMetadata } from "@aws-sdk/client-kms";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
  region,
} from "./helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";
import { accountId, createKey, scheduleDeletion } from "./kms.ts";

const names: string[] = [];
const keys: string[] = [];
let account: string;
let logsKey: KeyMetadata;

beforeAll(async () => {
  account = await accountId();
  logsKey = await createKey(account, { allowLogs: true });
  keys.push(logsKey.KeyId!);
});

afterAll(async () => {
  for (const name of names) await destroy(name);
  for (const key of keys) await scheduleDeletion(key);
});

function newName(label: string): string {
  const name = groupName(label);
  names.push(name);
  return name;
}

const accessDenied = {
  kind: "invalid input",
  code: "AccessDeniedException",
  status: 400,
  message:
    "The specified KMS key does not exist or is not allowed to be used with Arn '{log_group_arn}'",
  callMayHaveApplied: false,
};
const keyNotFound = {
  kind: "invalid input",
  code: "InvalidParameterException",
  status: 400,
  message: "The specified KMS Key Id could not be found.",
  callMayHaveApplied: false,
};

const createError = async (logGroupName: string, kmsKeyId?: string) =>
  failure(logs.createLogGroup({ logGroupName, kmsKeyId }));

test("a log group created with the ARN of a key that allows CloudWatch Logs reads back the same key ARN", async () => {
  const name = newName("kms-create");
  await logs.createLogGroup({ logGroupName: name, kmsKeyId: logsKey.Arn });
  const group = await read(name);
  expect(group!.kmsKeyId).toBe(logsKey.Arn);
});

test("create is refused with AccessDeniedException, and no group is created, when the key policy does not allow CloudWatch Logs", async () => {
  const key = await createKey(account, { allowLogs: false });
  keys.push(key.KeyId!);
  const name = newName("kms-no-policy");
  expectError(
    await createError(name, key.Arn),
    AwsInvalidInputError,
    accessDenied,
  );
  expect(await read(name)).toBeUndefined();
});

test("create is refused with the same AccessDeniedException, and no group is created, when the key ARN does not exist", async () => {
  const name = newName("kms-missing");
  const missingArn = `arn:aws:kms:${region}:${account}:key/00000000-0000-0000-0000-000000000000`;
  expectError(
    await createError(name, missingArn),
    AwsInvalidInputError,
    accessDenied,
  );
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when kmsKeyId is a bare key ID", async () => {
  const name = newName("kms-key-id");
  expectError(
    await createError(name, logsKey.KeyId),
    AwsInvalidInputError,
    keyNotFound,
  );
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when kmsKeyId is an alias name", async () => {
  const name = newName("kms-alias");
  expectError(
    await createError(name, "alias/aws/logs"),
    AwsInvalidInputError,
    keyNotFound,
  );
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when the key is asymmetric", async () => {
  const key = await createKey(account, {
    allowLogs: true,
    keySpec: "RSA_2048",
  });
  keys.push(key.KeyId!);
  const name = newName("kms-asymmetric");
  expectError(await createError(name, key.Arn), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message: "Invalid key usage specified, only encrypt/decrypt are supported.",
    callMayHaveApplied: false,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when the key is pending deletion", async () => {
  const key = await createKey(account, { allowLogs: true });
  keys.push(key.KeyId!);
  await scheduleDeletion(key.KeyId!);
  const name = newName("kms-pending");
  expectError(await createError(name, key.Arn), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message: "The specified KMS Key Id is not in active state",
    callMayHaveApplied: false,
  });
  expect(await read(name)).toBeUndefined();
});
