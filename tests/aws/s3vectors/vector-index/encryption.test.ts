import { randomUUID } from "node:crypto";
import { KMS } from "@aws-sdk/client-kms";
import { expect, test } from "vitest";
import {
  AwsPermissionError,
  vectorBucketArn as buildArn,
} from "../../../../blueprints/aws/s3vectors/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  client,
  failure,
  name,
  region,
  resources,
  settings,
  until,
} from "../helpers.ts";

const { bucket, index, register } = resources();

async function temporaryKey(...bucketNames: string[]) {
  const kms = new KMS({ region });
  const owner = await account();
  const sources = bucketNames.map((n) =>
    buildArn({ region, account: owner, vectorBucketName: n }),
  );
  const policy = (deny?: string) =>
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: "arn:aws:iam::" + owner + ":root" },
          Action: "kms:*",
          Resource: "*",
        },
        {
          Effect: "Allow",
          Principal: { Service: "indexing.s3vectors.amazonaws.com" },
          Action: "kms:Decrypt",
          Resource: "*",
          Condition: {
            StringEquals: { "aws:SourceAccount": owner },
            ArnLike: {
              "aws:SourceArn": sources.flatMap((arn) => [
                arn,
                arn + "/index/*",
              ]),
            },
          },
        },
        ...(deny
          ? [{ Effect: "Deny", Principal: "*", Action: deny, Resource: "*" }]
          : []),
      ],
    });
  const { KeyMetadata } = await kms.createKey({
    Description: "S3 Vectors encryption fixture " + bucketNames[0],
    Policy: policy(),
  });
  const KeyId = KeyMetadata!.Arn!;
  register(KeyId, async () => {
    await kms.scheduleKeyDeletion({ KeyId, PendingWindowInDays: 7 });
    await until(
      () => kms.describeKey({ KeyId }),
      (reply) => reply.KeyMetadata?.KeyState === "PendingDeletion",
    );
  });
  const encryptionConfiguration = {
    sseType: "aws:kms" as const,
    kmsKeyArn: KeyId,
  };

  const { CiphertextBlob } = await kms.generateDataKey({
    KeyId,
    KeySpec: "AES_256",
  });
  async function deny(
    action: "kms:GenerateDataKey" | "kms:Decrypt",
    assertions: () => Promise<void>,
  ) {
    await kms.putKeyPolicy({
      KeyId,
      PolicyName: "default",
      Policy: policy(action),
    });
    try {
      await until(async () => {
        try {
          if (action === "kms:Decrypt")
            await kms.decrypt({ KeyId, CiphertextBlob });
          else await kms.generateDataKey({ KeyId, KeySpec: "AES_256" });
          return false;
        } catch (error) {
          if (error instanceof Error && error.name === "AccessDeniedException")
            return true;
          throw error;
        }
      }, Boolean);
      await assertions();
    } finally {
      await kms.putKeyPolicy({
        KeyId,
        PolicyName: "default",
        Policy: policy(),
      });
    }
  }
  return { encryptionConfiguration, deny };
}

test(
  "Both create calls report a missing KMS key as AccessDeniedException",
  { tags: ["cost"] },
  async () => {
    const kmsKeyArn =
      "arn:aws:kms:" +
      region +
      ":" +
      (await account()) +
      ":key/" +
      randomUUID();
    const encryptionConfiguration = { sseType: "aws:kms" as const, kmsKeyArn };
    const { vectorBucketName } = await bucket();
    for (const create of [
      () => bucket({ vectorBucketName: name(), encryptionConfiguration }),
      () => index({ vectorBucketName, ...settings, encryptionConfiguration }),
    ]) {
      const error = await failure(create());
      expectError(error, AwsPermissionError, {
        status: 403,
        code: "AccessDeniedException",
        message: "Key '{arn}' does not exist (kms_request_id={requestId})",
      });
      expect(error.message).toContain(kmsKeyArn);
    }
  },
);

test(
  "An index inherits the bucket KMS key without GenerateDataKey, needs it for an explicit key and requires background decryption",
  { tags: ["cost"] },
  async () => {
    const vectorBucketName = name();
    const plain = name();
    const another = name();
    const { encryptionConfiguration, deny } = await temporaryKey(
      vectorBucketName,
      plain,
      another,
    );
    const { vectorBucketArn } = await bucket({
      vectorBucketName,
      encryptionConfiguration,
    });
    expect(
      (await client.getVectorBucket({ vectorBucketArn })).vectorBucket
        .encryptionConfiguration,
    ).toEqual(encryptionConfiguration);
    const inherited = await index({ vectorBucketName, ...settings });
    expect(
      (await client.getIndex({ indexArn: inherited.indexArn })).index
        .encryptionConfiguration,
    ).toEqual(encryptionConfiguration);
    const empty = await index({
      vectorBucketArn,
      ...settings,
      indexName: "empty",
      encryptionConfiguration: {},
    });
    expect(
      (await client.getIndex({ indexArn: empty.indexArn })).index
        .encryptionConfiguration,
    ).toEqual({ sseType: "AES256" });
    const override = await index({
      vectorBucketArn,
      ...settings,
      indexName: "override",
      encryptionConfiguration: { sseType: "AES256" },
    });
    expect(
      (await client.getIndex({ indexArn: override.indexArn })).index
        .encryptionConfiguration,
    ).toEqual({ sseType: "AES256" });
    await bucket({ vectorBucketName: plain });
    const { indexArn } = await index({
      vectorBucketName: plain,
      ...settings,
      encryptionConfiguration,
    });
    expect(
      (await client.getIndex({ indexArn })).index.encryptionConfiguration,
    ).toEqual(encryptionConfiguration);
    const vector = { key: "encrypted", data: { float32: [1, 0] } };
    await client.putVectors({ indexArn, vectors: [vector] });
    expect(
      (
        await client.getVectors({
          indexArn,
          keys: [vector.key],
          returnData: true,
        })
      ).vectors,
    ).toEqual([vector]);
    expect(
      (await client.listVectors({ indexArn, returnData: true })).vectors,
    ).toEqual([vector]);
    expect(
      (
        await client.queryVectors({
          indexArn,
          queryVector: vector.data,
          topK: 1,
        })
      ).vectors,
    ).toEqual([{ key: vector.key }]);
    await client.deleteVectors({ indexArn, keys: [vector.key] });
    expect(
      (await client.getVectors({ indexArn, keys: [vector.key] })).vectors,
    ).toEqual([]);

    await deny("kms:GenerateDataKey", async () => {
      for (const create of [
        () => bucket({ vectorBucketName: another, encryptionConfiguration }),
        () =>
          index({
            ...settings,
            vectorBucketName: plain,
            indexName: "explicit",
            encryptionConfiguration,
          }),
      ]) {
        const error = await failure(create());
        expectError(error, AwsPermissionError, {
          status: 403,
          code: "AccessDeniedException",
        });
        expect(error.message).toContain("kms:GenerateDataKey");
      }
      const created = await index({
        ...settings,
        vectorBucketName,
        indexName: "inherited",
      });
      expect(
        (await client.getIndex({ indexArn: created.indexArn })).index
          .encryptionConfiguration,
      ).toEqual(encryptionConfiguration);
    });
    await deny("kms:Decrypt", async () => {
      expectError(
        await failure(
          index({ ...settings, vectorBucketName, indexName: "blocked" }),
        ),
        AwsPermissionError,
        {
          status: 403,
          code: "AccessDeniedException",
          message:
            "Insufficient access to perform asynchronous indexing. Ensure that the key used to encrypt the index still exists, is active, and has a resource policy granting access to the S3 service principal 'indexing.s3vectors.amazonaws.com'. (kms_request_id={requestId})",
        },
      );
    });
  },
);
