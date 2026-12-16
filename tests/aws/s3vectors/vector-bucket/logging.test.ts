import { S3, type BucketLocationConstraint } from "@aws-sdk/client-s3";
import { expect, test } from "vitest";
import {
  bucketSelector,
  client,
  invalid,
  name,
  notFound,
  region,
  required,
  resources,
} from "../helpers.ts";

const { bucket, register } = resources();

function destination(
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

test("Both logging calls need one bucket selector and enabling requires a complete, existing destination", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  for (const selector of [{}, { vectorBucketName, vectorBucketArn }]) {
    await invalid(
      client.getVectorBucketLogging(selector as never),
      bucketSelector,
    );
    await invalid(
      client.putVectorBucketLogging({
        ...selector,
        vectorBucketLoggingStatus: {},
      } as never),
      bucketSelector,
    );
  }
  await invalid(
    client.putVectorBucketLogging({ vectorBucketName } as never),
    required("vectorBucketLoggingStatus"),
  );
  const config = destination(name(), "logs/", "EventTime");
  for (const path of [
    "targetBucket",
    "targetPrefix",
    "targetObjectKeyFormat",
    "targetObjectKeyFormat.partitionedPrefix",
    "targetObjectKeyFormat.partitionedPrefix.partitionDateSource",
  ]) {
    const vectorBucketLoggingStatus = structuredClone(config);
    const keys = path.split(".");
    const last = keys.pop()!;
    const parent = keys.reduce<Record<string, unknown>>(
      (object, key) => object[key] as Record<string, unknown>,
      vectorBucketLoggingStatus.loggingEnabled,
    );
    delete parent[last];
    await invalid(
      client.putVectorBucketLogging({
        vectorBucketArn,
        vectorBucketLoggingStatus,
      } as never),
      required(
        "vectorBucketLoggingStatus/loggingEnabled/" + path.replaceAll(".", "/"),
      ),
    );
  }
  await invalid(
    client.putVectorBucketLogging({
      vectorBucketName,
      vectorBucketLoggingStatus: config,
    }),
    "The target bucket for logging does not exist.",
  );
  expect(
    (await client.getVectorBucketLogging({ vectorBucketArn }))
      .vectorBucketLoggingStatus,
  ).toEqual({});
});

test(
  "A new bucket accepts EventTime and DeliveryTime, replaces the prefix and clears logging with an empty status",
  { tags: ["cost"] },
  async () => {
    const s3 = new S3({ region });
    const Bucket = name();
    await s3.createBucket({
      Bucket,
      ...(region === "us-east-1"
        ? {}
        : {
            CreateBucketConfiguration: {
              LocationConstraint: region as BucketLocationConstraint,
            },
          }),
    });
    register("s3://" + Bucket, async () => {
      try {
        await s3.deleteBucket({ Bucket });
      } catch (error) {
        if (!(error instanceof Error && error.name === "NoSuchBucket"))
          throw error;
      }
      await expect(s3.headBucket({ Bucket })).rejects.toMatchObject({
        $metadata: { httpStatusCode: 404 },
      });
    });
    // Leave delivery disabled on the destination. These reads prove configuration only.
    const { vectorBucketName, vectorBucketArn } = await bucket();
    const read = async () =>
      (await client.getVectorBucket({ vectorBucketArn })).vectorBucket;
    const original = await read();
    const maxPrefix = "é".repeat(400);
    const first = destination(Bucket, maxPrefix, "EventTime");
    const second = destination(Bucket, "", "DeliveryTime");
    await client.putVectorBucketLogging({
      vectorBucketName,
      vectorBucketLoggingStatus: first,
    });
    await invalid(
      client.putVectorBucketLogging({
        vectorBucketArn,
        vectorBucketLoggingStatus: destination(
          Bucket,
          maxPrefix + "x",
          "EventTime",
        ),
      }),
      "The target prefix is invalid or exceeds the maximum allowed size.",
    );
    expect(
      (await client.getVectorBucketLogging({ vectorBucketArn }))
        .vectorBucketLoggingStatus,
    ).toEqual(first);
    expect(await read()).toEqual(original);
    await client.putVectorBucketLogging({
      vectorBucketArn,
      vectorBucketLoggingStatus: second,
    });
    expect(
      (await client.getVectorBucketLogging({ vectorBucketName }))
        .vectorBucketLoggingStatus,
    ).toEqual(second);
    expect(await read()).toEqual(original);
    await client.putVectorBucketLogging({
      vectorBucketName,
      vectorBucketLoggingStatus: {},
    });
    expect(
      (await client.getVectorBucketLogging({ vectorBucketArn }))
        .vectorBucketLoggingStatus,
    ).toEqual({});
    expect(await read()).toEqual(original);
    await client.putVectorBucketLogging({
      vectorBucketArn,
      vectorBucketLoggingStatus: first,
    });
    await client.deleteVectorBucket({ vectorBucketArn });
    await notFound(
      client.getVectorBucketLogging({ vectorBucketArn }),
      "vector bucket",
    );
  },
);
