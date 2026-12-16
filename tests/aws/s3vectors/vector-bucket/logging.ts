import { S3, type BucketLocationConstraint } from "@aws-sdk/client-s3";
import { expect } from "vitest";
import { name, region, type resources, until } from "../helpers.ts";

export function destination(
  targetBucket: string,
  targetPrefix: string,
  partitionDateSource: "EventTime" | "DeliveryTime",
) {
  return {
    loggingEnabled: {
      targetBucket,
      targetPrefix,
      targetObjectKeyFormat: { partitionedPrefix: { partitionDateSource } },
    },
  };
}

export async function logBucket(
  register: ReturnType<typeof resources>["register"],
  {
    location = region,
    objectLock,
    logPrefix,
  }: { location?: string; objectLock?: boolean; logPrefix?: string } = {},
) {
  const s3 = new S3({ region: location });
  const Bucket = name();
  await s3.createBucket({
    Bucket,
    ObjectLockEnabledForBucket: objectLock,
    ...(location === "us-east-1"
      ? {}
      : {
          CreateBucketConfiguration: {
            LocationConstraint: location as BucketLocationConstraint,
          },
        }),
  });
  async function removeBucket() {
    await until(
      async () => {
        try {
          if (logPrefix) {
            const { Contents } = await s3.listObjectsV2({
              Bucket,
              Prefix: logPrefix,
            });
            if (Contents?.length) {
              const { Errors } = await s3.deleteObjects({
                Bucket,
                Delete: { Objects: Contents.map(({ Key }) => ({ Key })) },
              });
              expect(Errors?.length ?? 0).toBe(0);
              return false;
            }
          }
          await s3.deleteBucket({ Bucket });
          return true;
        } catch (error) {
          if (!(error instanceof Error)) throw error;
          if (error.name === "NoSuchBucket") return true;
          // A final delivery can arrive between the empty listing and deletion.
          if (logPrefix && error.name === "BucketNotEmpty") return false;
          throw error;
        }
      },
      Boolean,
      90_000,
    );
    await expect(s3.headBucket({ Bucket })).rejects.toMatchObject({
      $metadata: { httpStatusCode: 404 },
    });
  }
  register("s3://" + Bucket, removeBucket, location);
  return { s3, Bucket };
}
