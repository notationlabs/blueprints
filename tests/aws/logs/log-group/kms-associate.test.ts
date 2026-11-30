import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AssociateKmsKeyCommand,
  CreateLogGroupCommand,
  DisassociateKmsKeyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import type { KeyMetadata } from "@aws-sdk/client-kms";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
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
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  return name;
}

test("associate, replace and disassociate of a KMS key each show in the next DescribeLogGroups", async () => {
  const name = await newGroup("kms-associate");

  await logs.send(
    new AssociateKmsKeyCommand({ logGroupName: name, kmsKeyId: keyA.Arn }),
  );
  expect((await read(name))!.kmsKeyId).toBe(keyA.Arn);

  await logs.send(
    new AssociateKmsKeyCommand({ logGroupName: name, kmsKeyId: keyB.Arn }),
  );
  expect((await read(name))!.kmsKeyId).toBe(keyB.Arn);

  await logs.send(new DisassociateKmsKeyCommand({ logGroupName: name }));
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("disassociate on a log group with no KMS key succeeds", async () => {
  const name = await newGroup("kms-disassociate-none");
  const response = await logs.send(
    new DisassociateKmsKeyCommand({ logGroupName: name }),
  );
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("associate on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await caught(() =>
    logs.send(
      new AssociateKmsKeyCommand({
        logGroupName: groupName("kms-missing"),
        kmsKeyId: keyA.Arn,
      }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});

test("disassociate on a missing log group is refused with ResourceNotFoundException", async () => {
  const error = await caught(() =>
    logs.send(
      new DisassociateKmsKeyCommand({ logGroupName: groupName("kms-missing") }),
    ),
  );
  expect(error).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});

test("associate with both logGroupName and resourceIdentifier is refused with ValidationException and sets no key", async () => {
  const name = await newGroup("kms-both-ids");
  const arn = (await read(name))!.logGroupArn!;
  const error = await caught(() =>
    logs.send(
      new AssociateKmsKeyCommand({
        logGroupName: name,
        resourceIdentifier: arn,
        kmsKeyId: keyA.Arn,
      }),
    ),
  );
  expect(error).toEqual({
    name: "ValidationException",
    message:
      "resourceIdentifier should not be specified with any other log group attributes",
    status: 400,
  });
  expect(await read(name)).not.toHaveProperty("kmsKeyId");
});

test("associate refuses a key CloudWatch Logs can't use, a missing key and a key ID, and keeps the old key", async () => {
  const account = await accountId();
  const denied = await createKey(account, { allowLogs: false });
  try {
    const name = await newGroup("kms-associate-refused");
    await logs.send(
      new AssociateKmsKeyCommand({ logGroupName: name, kmsKeyId: keyA.Arn }),
    );
    const accessDenied = {
      name: "AccessDeniedException",
      message: `The specified KMS key does not exist or is not allowed to be used with Arn '${(await read(name))!.logGroupArn}'`,
      status: 400,
    };
    const missingArn = keyA.Arn!.replace(
      keyA.KeyId!,
      "00000000-0000-0000-0000-000000000000",
    );
    const associate = (kmsKeyId: string) =>
      caught(() =>
        logs.send(new AssociateKmsKeyCommand({ logGroupName: name, kmsKeyId })),
      );
    expect(await associate(denied.Arn!)).toEqual(accessDenied);
    expect(await associate(missingArn)).toEqual(accessDenied);
    expect(await associate(keyB.KeyId!)).toEqual({
      name: "InvalidParameterException",
      message: "The specified KMS Key Id could not be found.",
      status: 400,
    });
    expect((await read(name))!.kmsKeyId).toBe(keyA.Arn);
  } finally {
    await scheduleDeletion(denied.KeyId!);
  }
});
