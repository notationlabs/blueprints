import {
  CreateKeyCommand,
  KMSClient,
  ScheduleKeyDeletionCommand,
  type KeyMetadata,
} from "@aws-sdk/client-kms";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { region } from "./helpers.ts";

export const kms = new KMSClient({ region });

export async function accountId(): Promise<string> {
  const { Account } = await new STSClient({ region }).send(
    new GetCallerIdentityCommand({}),
  );
  return Account!;
}

// Creates a KMS key. The key policy gives the account root full access, and
// when `allowLogs` is set, lets CloudWatch Logs in this region use the key for
// log groups of this account.
export async function createKey(
  account: string,
  options: { allowLogs: boolean; keySpec?: "RSA_2048" },
): Promise<KeyMetadata> {
  const statements: object[] = [
    {
      Sid: "root",
      Effect: "Allow",
      Principal: { AWS: `arn:aws:iam::${account}:root` },
      Action: "kms:*",
      Resource: "*",
    },
  ];
  if (options.allowLogs) {
    statements.push({
      Sid: "logs",
      Effect: "Allow",
      Principal: { Service: `logs.${region}.amazonaws.com` },
      Action: [
        "kms:Encrypt*",
        "kms:Decrypt*",
        "kms:ReEncrypt*",
        "kms:GenerateDataKey*",
        "kms:Describe*",
      ],
      Resource: "*",
      Condition: {
        ArnLike: {
          "kms:EncryptionContext:aws:logs:arn": `arn:aws:logs:${region}:${account}:log-group:*`,
        },
      },
    });
  }
  const { KeyMetadata } = await kms.send(
    new CreateKeyCommand({
      Description: "blueprints aws/cloudwatch-logs/log-group test",
      Policy: JSON.stringify({ Version: "2012-10-17", Statement: statements }),
      ...(options.keySpec
        ? { KeySpec: options.keySpec, KeyUsage: "ENCRYPT_DECRYPT" }
        : {}),
    }),
  );
  return KeyMetadata!;
}

// Schedules deletion of a key. Ignores a key already pending deletion.
export async function scheduleDeletion(keyId: string): Promise<void> {
  try {
    await kms.send(
      new ScheduleKeyDeletionCommand({ KeyId: keyId, PendingWindowInDays: 7 }),
    );
  } catch (error: any) {
    if (error.name !== "KMSInvalidStateException") throw error;
  }
}
