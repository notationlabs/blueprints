import { afterAll, beforeAll, expect, test } from "vitest";
import { CreateLogGroupCommand } from "@aws-sdk/client-cloudwatch-logs";
import type { KeyMetadata } from "@aws-sdk/client-kms";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
  region,
} from "./helpers.ts";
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

function groupArn(name: string): string {
  return `arn:aws:logs:${region}:${account}:log-group:${name}`;
}

test("a log group created with the ARN of a key that allows CloudWatch Logs reads back the same key ARN", async () => {
  const name = newName("kms-create");
  await logs.send(
    new CreateLogGroupCommand({ logGroupName: name, kmsKeyId: logsKey.Arn }),
  );
  const group = await read(name);
  expect(group!.kmsKeyId).toBe(logsKey.Arn);
});

test("create is refused with AccessDeniedException, and no group is created, when the key policy does not allow CloudWatch Logs", async () => {
  const key = await createKey(account, { allowLogs: false });
  keys.push(key.KeyId!);
  const name = newName("kms-no-policy");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({ logGroupName: name, kmsKeyId: key.Arn }),
    ),
  );
  expect(error).toEqual({
    name: "AccessDeniedException",
    message: `The specified KMS key does not exist or is not allowed to be used with Arn '${groupArn(name)}'`,
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with the same AccessDeniedException, and no group is created, when the key ARN does not exist", async () => {
  const name = newName("kms-missing");
  const missingArn = `arn:aws:kms:${region}:${account}:key/00000000-0000-0000-0000-000000000000`;
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({ logGroupName: name, kmsKeyId: missingArn }),
    ),
  );
  expect(error).toEqual({
    name: "AccessDeniedException",
    message: `The specified KMS key does not exist or is not allowed to be used with Arn '${groupArn(name)}'`,
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when kmsKeyId is a bare key ID", async () => {
  const name = newName("kms-key-id");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({
        logGroupName: name,
        kmsKeyId: logsKey.KeyId,
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "The specified KMS Key Id could not be found.",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when kmsKeyId is an alias name", async () => {
  const name = newName("kms-alias");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({
        logGroupName: name,
        kmsKeyId: "alias/aws/logs",
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "The specified KMS Key Id could not be found.",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when the key is asymmetric", async () => {
  const key = await createKey(account, {
    allowLogs: true,
    keySpec: "RSA_2048",
  });
  keys.push(key.KeyId!);
  const name = newName("kms-asymmetric");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({ logGroupName: name, kmsKeyId: key.Arn }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "Invalid key usage specified, only encrypt/decrypt are supported.",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("create is refused with InvalidParameterException, and no group is created, when the key is pending deletion", async () => {
  const key = await createKey(account, { allowLogs: true });
  keys.push(key.KeyId!);
  await scheduleDeletion(key.KeyId!);
  const name = newName("kms-pending");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({ logGroupName: name, kmsKeyId: key.Arn }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "The specified KMS Key Id is not in active state",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});
