import { paginateListObjectsV2 } from "@aws-sdk/client-s3";
import type { QueryVectorsCommandOutput } from "@aws-sdk/client-s3vectors";
import { expect, test } from "vitest";
import {
  account,
  client,
  name,
  region,
  resources,
  settings,
  until,
} from "../helpers.ts";
import { destination, logBucket } from "./logging.ts";

const { bucket, index, register } = resources();
const hourMs = 3_600_000;
const root = "access/";

async function loggingSource(dateSource: "EventTime" | "DeliveryTime") {
  const { vectorBucketArn, vectorBucketName } = await bucket();
  const { indexArn, indexName } = await index({
    ...settings,
    vectorBucketArn,
    metadataConfiguration: {
      textSearchConfigurations: [{ metadataKey: "title" }],
    },
  });
  const prefix = root + (dateSource === "EventTime" ? "event-" : "delivery/");
  return {
    vectorBucketArn,
    vectorBucketName,
    indexArn,
    indexName,
    dateSource,
    prefix,
    queryText: name(),
    filterValue: name(),
    requests: new Map<string, number>(),
    seen: new Set<string>(),
    delivered: false,
  };
}

type Source = Awaited<ReturnType<typeof loggingSource>>;
type Target = Awaited<ReturnType<typeof logBucket>>;

function checkDate(
  suffix: string,
  dateSource: Source["dateSource"],
  requestTime: string,
) {
  const pieces =
    /^(\d{4})\/(\d{2})\/(\d{2})\/\1-\2-\3-(\d{2})-(\d{2})-(\d{2})-.+$/.exec(
      suffix,
    );
  expect(pieces).toBeTruthy();
  const [, year, month, day, hour, minute, second] = pieces!;
  const date = [year, month, day].join("-");
  const time = [hour, minute, second].join(":");
  if (dateSource === "EventTime") {
    expect(date).toBe(requestTime.slice(0, 10));
    expect(time).toBe("00:00:00");
  } else {
    const delivered = Date.parse(date + "T" + time + "Z");
    expect(delivered).toBeGreaterThanOrEqual(Date.parse(requestTime) - 1_000);
    expect(delivered).toBeLessThanOrEqual(Date.now() + 60_000);
  }
}

async function hasDelivery(
  { s3, Bucket }: Target,
  owner: string,
  source: Source,
) {
  const {
    vectorBucketArn,
    vectorBucketName,
    indexArn,
    indexName,
    prefix,
    dateSource,
  } = source;
  const Prefix = prefix + [owner, region, vectorBucketName, ""].join("/");
  for await (const { Contents } of paginateListObjectsV2(
    { client: s3 },
    { Bucket, Prefix },
  )) {
    for (const { Key } of Contents ?? []) {
      if (!Key || source.seen.has(Key)) continue;
      const { Body } = await s3.getObject({ Bucket, Key });
      const records = (await Body!.transformToString()).trim().split(/\r?\n/);
      source.seen.add(Key);
      for (const record of records) {
        // Match only our requests. The full record includes the caller identity and IP address.
        const fields = record.split(/\s+/);
        const sentAt = source.requests.get(fields[8]!);
        if (sentAt === undefined) continue;
        expect(
          fields.slice(0, 4).join(" ") ===
            [vectorBucketArn, vectorBucketName, indexArn, indexName].join(" "),
        ).toBe(true);
        expect(fields.slice(9, 12)).toEqual([
          "S3Vectors.QueryVectors",
          "200",
          "-",
        ]);
        // Quoted user agents can contain spaces. The timestamp and query flags follow the last quote.
        const tail = record
          .slice(record.lastIndexOf('"') + 1)
          .trim()
          .split(/\s+/);
        const requestTime = tail[5]!;
        expect(Math.abs(Date.parse(requestTime) - sentAt)).toBeLessThan(
          120_000,
        );
        expect(tail.slice(6, 11)).toEqual(["Yes", "Yes", "1", "Yes", "-"]);
        expect(
          record.includes(source.queryText) ||
            record.includes(source.filterValue),
        ).toBe(false);
        checkDate(Key.slice(Prefix.length), dateSource, requestTime);
        return true;
      }
    }
  }
  return false;
}

async function sendQuery(source: Source) {
  const sentAt = Date.now();
  const result = (await client.queryVectors({
    indexArn: source.indexArn,
    topK: 1,
    queryVector: { float32: [1, 0] },
    queryTexts: [{ metadataKey: "title", text: source.queryText }],
    filter: { category: source.filterValue },
  })) as QueryVectorsCommandOutput;
  expect(result.$metadata.requestId).toBeTruthy();
  source.requests.set(result.$metadata.requestId!, sentAt);
}

test(
  "S3 delivers query records with the request ID under both event and delivery date prefixes",
  { tags: ["cost"], timeout: 4 * hourMs + 600_000 },
  async () => {
    const owner = await account();
    const target = await logBucket(register, { logPrefix: root });
    const { s3, Bucket } = target;
    const sources = [
      await loggingSource("EventTime"),
      await loggingSource("DeliveryTime"),
    ];
    await s3.putBucketPolicy({
      Bucket,
      Policy: JSON.stringify({
        Version: "2012-10-17",
        Statement: sources.map(({ vectorBucketArn, prefix }) => ({
          Effect: "Allow",
          Principal: { Service: "logging.s3.amazonaws.com" },
          Action: "s3:PutObject",
          Resource: "arn:aws:s3:::" + Bucket + "/" + prefix + "*",
          Condition: {
            StringEquals: { "aws:SourceAccount": owner },
            ArnLike: { "aws:SourceArn": vectorBucketArn },
          },
        })),
      }),
    });
    register("s3://" + Bucket + "/policy", () =>
      s3.deleteBucketPolicy({ Bucket }),
    );
    for (const source of sources) {
      const { vectorBucketArn, prefix, dateSource } = source;
      await client.putVectorBucketLogging({
        vectorBucketArn,
        vectorBucketLoggingStatus: destination(Bucket, prefix, dateSource),
      });
      register(vectorBucketArn + "/logging", () =>
        client.putVectorBucketLogging({
          vectorBucketArn,
          vectorBucketLoggingStatus: {},
        }),
      );
    }

    await until(
      async () => {
        for (const source of sources) {
          if (source.delivered) continue;
          source.delivered = await hasDelivery(target, owner, source);
          // Delivery is best effort. Repeat the query until a matching record arrives.
          if (!source.delivered) await sendQuery(source);
        }
        return sources.filter((s) => s.delivered).map((s) => s.dateSource);
      },
      (delivered) => delivered.length === sources.length,
      4 * hourMs,
      60_000,
    );
  },
);
