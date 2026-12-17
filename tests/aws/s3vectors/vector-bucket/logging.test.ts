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
import { destination, logBucket } from "./logging.ts";

const { bucket, register } = resources();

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
    const { Bucket } = await logBucket(register);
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

test(
  "Logging rejects locked, cross-Region and KMS destinations without changing the previous destination",
  { tags: ["cost"] },
  async () => {
    const good = await logBucket(register);
    const { s3, Bucket } = await logBucket(register);
    const locked = await logBucket(register, { objectLock: true });
    const other = await logBucket(register, {
      location: region === "eu-west-1" ? "eu-west-2" : "eu-west-1",
    });
    const { vectorBucketArn } = await bucket();
    const write = (target: string) =>
      client.putVectorBucketLogging({
        vectorBucketArn,
        vectorBucketLoggingStatus: destination(target, "logs/", "EventTime"),
      });
    const read = async () =>
      (await client.getVectorBucketLogging({ vectorBucketArn }))
        .vectorBucketLoggingStatus;
    await write(good.Bucket);
    const original = destination(good.Bucket, "logs/", "EventTime");
    expect(await read()).toEqual(original);
    for (const [target, message] of [
      [locked.Bucket, "The target bucket must not have Object Lock enabled."],
      [
        other.Bucket,
        "The source and target bucket must be in the same region.",
      ],
    ] as const) {
      await invalid(write(target), message);
      expect(await read()).toEqual(original);
    }
    for (const SSEAlgorithm of ["aws:kms", "aws:kms:dsse"] as const) {
      await s3.putBucketEncryption({
        Bucket,
        ServerSideEncryptionConfiguration: {
          Rules: [{ ApplyServerSideEncryptionByDefault: { SSEAlgorithm } }],
        },
      });
      expect(
        (await s3.getBucketEncryption({ Bucket }))
          .ServerSideEncryptionConfiguration?.Rules?.[0]
          ?.ApplyServerSideEncryptionByDefault?.SSEAlgorithm,
      ).toBe(SSEAlgorithm);
      await invalid(
        write(Bucket),
        "The target bucket default encryption must not use SSE-KMS or DSSE-KMS.",
      );
      expect(await read()).toEqual(original);
    }
  },
);

test(
  "Logging accepts a Requester Pays destination at configuration time",
  { tags: ["cost"] },
  async () => {
    const { s3, Bucket } = await logBucket(register);
    await s3.putBucketRequestPayment({
      Bucket,
      RequestPaymentConfiguration: { Payer: "Requester" },
    });
    expect((await s3.getBucketRequestPayment({ Bucket })).Payer).toBe(
      "Requester",
    );
    const { vectorBucketArn } = await bucket();
    const vectorBucketLoggingStatus = destination(
      Bucket,
      "logs/",
      "DeliveryTime",
    );
    await client.putVectorBucketLogging({
      vectorBucketArn,
      vectorBucketLoggingStatus,
    });
    expect(
      (await client.getVectorBucketLogging({ vectorBucketArn }))
        .vectorBucketLoggingStatus,
    ).toEqual(vectorBucketLoggingStatus);
  },
);
