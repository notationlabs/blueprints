import {
  CreateKeyCommand,
  KMSClient,
  ScheduleKeyDeletionCommand,
  type KeyMetadata,
} from "@aws-sdk/client-kms";
import { region } from "./helpers.ts";

export const kms = new KMSClient({ region });

// Creates a symmetric KMS key with the default key policy, which gives the
// account full access.
export async function createKey(): Promise<KeyMetadata> {
  const { KeyMetadata } = await kms.send(
    new CreateKeyCommand({ Description: "blueprints aws/sqs/queue test" }),
  );
  return KeyMetadata!;
}

// Schedules deletion of a key after the 7-day minimum. Ignores a key already
// pending deletion.
export async function scheduleDeletion(keyId: string): Promise<void> {
  try {
    await kms.send(
      new ScheduleKeyDeletionCommand({ KeyId: keyId, PendingWindowInDays: 7 }),
    );
  } catch (error: any) {
    if (error.name !== "KMSInvalidStateException") throw error;
  }
}
