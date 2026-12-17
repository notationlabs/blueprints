import { randomUUID } from "node:crypto";
import { KMS } from "@aws-sdk/client-kms";
import { type CreateActivityInput } from "../../../blueprints/aws/sfn/index.ts";
import {
  account,
  invalid,
  name,
  region,
  required,
  type resources,
  until,
} from "./helpers.ts";

export async function verifyEncryptionErrors(
  send: (
    config: NonNullable<CreateActivityInput["encryptionConfiguration"]>,
  ) => Promise<unknown>,
) {
  const kmsKeyId =
    "arn:aws:kms:" + region + ":" + (await account()) + ":key/" + randomUUID();
  const own = { type: "AWS_OWNED_KEY" };
  const managed = { type: "CUSTOMER_MANAGED_KMS_KEY" };
  await required(send({} as never), "encryptionConfiguration.type");
  for (const [extra, field] of [
    [{ kmsKeyId }, "kmsKeyId"],
    [{ kmsDataKeyReusePeriodSeconds: 90 }, "kmsDataKeyReusePeriodSeconds"],
  ] as const) {
    await invalid(
      send({ ...own, ...extra } as never),
      "InvalidEncryptionConfiguration",
      "Invalid Encryption Configuration: Custom " +
        field +
        " is not allowed when selecting AWS_OWNED_KEY.",
    );
  }
  await invalid(
    send(managed as never),
    "InvalidEncryptionConfiguration",
    "Invalid Encryption Configuration: Must set a valid kmsKeyId.",
  );
  await invalid(
    send({ ...managed, kmsKeyId } as never),
    "InvalidEncryptionConfiguration",
    "Key '{key}' does not exist {details}",
  );
  for (const kmsDataKeyReusePeriodSeconds of [59, 901]) {
    await invalid(
      send({ ...managed, kmsKeyId, kmsDataKeyReusePeriodSeconds } as never),
      "ValidationException",
    );
  }
}

export async function temporaryKey(
  register: ReturnType<typeof resources>["register"],
) {
  const kms = new KMS({ region });
  const { KeyMetadata } = await kms.createKey({
    Description: "Step Functions fixture " + name(),
  });
  const KeyId = KeyMetadata!.Arn!;
  register(KeyId, async () => {
    await kms.scheduleKeyDeletion({ KeyId, PendingWindowInDays: 7 });
    await until(
      () => kms.describeKey({ KeyId }),
      (r) => r.KeyMetadata?.KeyState === "PendingDeletion",
    );
  });
  return {
    keyArn: KeyId,
    keyId: KeyMetadata!.KeyId!,
    async createAlias() {
      const AliasName = "alias/" + name();
      await kms.createAlias({ AliasName, TargetKeyId: KeyId });
      register(AliasName, () => kms.deleteAlias({ AliasName }));
      return AliasName;
    },
    async disable() {
      await kms.disableKey({ KeyId });
      await until(
        () => kms.describeKey({ KeyId }),
        (result) => result.KeyMetadata?.KeyState === "Disabled",
      );
    },
    async enable() {
      await kms.enableKey({ KeyId });
      await until(
        () => kms.describeKey({ KeyId }),
        (result) => result.KeyMetadata?.KeyState === "Enabled",
      );
    },
  };
}
