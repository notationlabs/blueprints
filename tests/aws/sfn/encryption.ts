import { randomUUID } from "node:crypto";
import { type CreateActivityInput } from "../../../blueprints/aws/sfn/index.ts";
import { account, invalid, region, required } from "./helpers.ts";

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
