import { afterAll, beforeAll, expect, test } from "vitest";
import type { KeyMetadata } from "@aws-sdk/client-kms";
import { matchError } from "@notation/blueprints-core";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  httpStatus,
  invalidValidation,
  logs,
  missingGroup,
} from "./helpers.ts";
import { accountId, createKey, scheduleDeletion } from "./kms.ts";

const names: string[] = [];
let keyA: KeyMetadata;
let keyB: KeyMetadata;

beforeAll(async () => {
  const account = await accountId();
  keyA = await createKey(account, { allowLogs: true });
  keyB = await createKey(account, { allowLogs: true });
});

afterAll(async () => {
  for (const name of names) await destroy(name);
  for (const key of [keyA, keyB]) if (key) await scheduleDeletion(key.KeyId!);
});

async function newGroup(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  return name;
}

test("associate, replace and disassociate of a KMS key each show in the next DescribeLogGroups", async () => {
  const name = await newGroup("kms-associate");

  await logs.associateKmsKey({ logGroupName: name, kmsKeyId: keyA.Arn! });
  expect((await read(name))!.kmsKeyId).toBe(keyA.Arn);

  await logs.associateKmsKey({ logGroupName: name, kmsKeyId: keyB.Arn! });
  expect((await read(name))!.kmsKeyId).toBe(keyB.Arn);

  await logs.disassociateKmsKey({ logGroupName: name });
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("disassociate on a log group with no KMS key succeeds", async () => {
  const name = await newGroup("kms-disassociate-none");
  const response = await logs.disassociateKmsKey({ logGroupName: name });
  expect(httpStatus(response)).toBe(200);
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("associate on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await failure(
    logs.associateKmsKey({
      logGroupName: groupName("kms-missing"),
      kmsKeyId: keyA.Arn!,
    }),
  );
  expect(matchError(error, logs.associateKmsKey)).toEqual(missingGroup);
});

test("disassociate on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await failure(
    logs.disassociateKmsKey({ logGroupName: groupName("kms-missing") }),
  );
  expect(matchError(error, logs.disassociateKmsKey)).toEqual(missingGroup);
});

test("associate with both logGroupName and resourceIdentifier is refused with ValidationException and sets no key", async () => {
  const name = await newGroup("kms-both-ids");
  const arn = (await read(name))!.logGroupArn;
  const error = await failure(
    logs.associateKmsKey({
      logGroupName: name,
      resourceIdentifier: arn,
      kmsKeyId: keyA.Arn!,
    }),
  );
  expect(matchError(error, logs.associateKmsKey)).toEqual(invalidValidation);
  // The entry has no message, so this checks the one that the service sent.
  expect(error.message).toBe(
    "resourceIdentifier should not be specified with any other log group attributes",
  );
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("associate refuses a key CloudWatch Logs can't use, a missing key and a key ID, and keeps the old key", async () => {
  const account = await accountId();
  const denied = await createKey(account, { allowLogs: false });
  try {
    const name = await newGroup("kms-associate-refused");
    await logs.associateKmsKey({ logGroupName: name, kmsKeyId: keyA.Arn! });
    const accessDenied = {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message:
        "The specified KMS key does not exist or is not allowed to be used with Arn '{log_group_arn}'",
      callMayHaveApplied: false,
    };
    const missingArn = keyA.Arn!.replace(
      keyA.KeyId!,
      "00000000-0000-0000-0000-000000000000",
    );
    const associate = async (kmsKeyId: string) =>
      matchError(
        await failure(logs.associateKmsKey({ logGroupName: name, kmsKeyId })),
        logs.associateKmsKey,
      );
    expect(await associate(denied.Arn!)).toEqual(accessDenied);
    expect(await associate(missingArn)).toEqual(accessDenied);
    expect(await associate(keyB.KeyId!)).toEqual({
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "The specified KMS Key Id could not be found.",
      callMayHaveApplied: false,
    });
    expect((await read(name))!.kmsKeyId).toBe(keyA.Arn);
  } finally {
    await scheduleDeletion(denied.KeyId!);
  }
});
