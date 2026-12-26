import { IAMClient, PutUserPolicyCommand } from "@aws-sdk/client-iam";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  bucketCall,
  deleteObjects,
  makeBucket,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { makeSource, r2Client, region, sippy } from "./setup.ts";

const objects = { "a.txt": "first", "b.txt": "second" };
const keys = [...Object.keys(objects), "meta.csv"];
let source: Awaited<ReturnType<typeof makeSource>>;
let r2: S3Client;
const buckets: string[] = [];
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const s3 = () => new S3Client({ region });

beforeAll(async () => {
  source = await makeSource(objects);
  r2 = await r2Client();
}, 180_000);
afterAll(async () => {
  for (const bucket of buckets) {
    await settle(
      bucketCall("PUT", bucket, "/domains/managed", {
        body: { enabled: false },
      }),
    );
    await settle(sippy("DELETE", bucket));
    await deleteObjects(bucket, keys);
  }
  await removeBuckets();
  if (source) {
    await settle(
      s3().send(
        new DeleteObjectCommand({
          Bucket: source.name,
          Key: "meta.csv",
        }),
      ),
    );
    await source.remove();
  }
}, 120_000);

const enabledBucket = async () => {
  const bucket = await makeBucket("sippy");
  buckets.push(bucket);
  await sippy("PUT", bucket, source.config);
  return bucket;
};
const get = async (Bucket: string, Key: string) =>
  (
    await r2.send(new GetObjectCommand({ Bucket, Key }))
  ).Body!.transformToString();
const stored = async (Bucket: string) =>
  ((await r2.send(new ListObjectsV2Command({ Bucket }))).Contents ?? []).map(
    ({ Key }) => Key,
  );

test("a copy keeps the object's content type and user metadata, and doesn't follow later changes in the source", async () => {
  const put = (Body: string) =>
    s3().send(
      new PutObjectCommand({
        Bucket: source.name,
        Key: "meta.csv",
        Body,
        ContentType: "text/csv",
        CacheControl: "max-age=60",
        ContentDisposition: "attachment",
        Metadata: { owner: "blueprints" },
      }),
    );
  await put("before");
  const bucket = await enabledBucket();
  expect(await get(bucket, "meta.csv")).toBe("before");
  await expect.poll(() => stored(bucket)).toEqual(["meta.csv"]);
  const head = await r2.send(
    new HeadObjectCommand({ Bucket: bucket, Key: "meta.csv" }),
  );
  expect({
    type: head.ContentType,
    cache: head.CacheControl,
    disposition: head.ContentDisposition,
    metadata: head.Metadata,
  }).toEqual({
    type: "text/csv",
    cache: "max-age=60",
    disposition: "attachment",
    metadata: { owner: "blueprints" },
  });
  await put("after");
  expect(await get(bucket, "meta.csv")).toBe("before");
});

test(
  "a read through the public development URL copies the object",
  { timeout: 180_000 },
  async () => {
    const bucket = await enabledBucket();
    const { domain } = (
      await bucketCall<{ domain: string }>("PUT", bucket, "/domains/managed", {
        body: { enabled: true },
      })
    ).result;
    await expect
      .poll(
        async () => {
          const response = await fetch(`https://${domain}/b.txt`);
          return [response.status, await response.text()];
        },
        { timeout: 120_000, interval: 3_000 },
      )
      .toEqual([200, "second"]);
    await expect.poll(() => stored(bucket)).toEqual(["b.txt"]);
  },
);

test(
  "a source key that can't list the source bucket is refused, and one that can list but not read is accepted and can't copy",
  { timeout: 300_000 },
  async () => {
    const bucket = await makeBucket("sippy");
    buckets.push(bucket);
    const arn = `arn:aws:s3:::${source.name}`;
    const outcomes: Record<string, string> = {};
    for (const Action of ["s3:GetObject*", "s3:ListBucket*"]) {
      await new IAMClient({ region }).send(
        new PutUserPolicyCommand({
          UserName: source.name,
          PolicyName: "read",
          PolicyDocument: JSON.stringify({
            Version: "2012-10-17",
            Statement: [
              { Effect: "Allow", Action, Resource: [arn, `${arn}/*`] },
            ],
          }),
        }),
      );
      // IAM takes some seconds to apply a changed policy.
      await sleep(45_000);
      const put = await settle(sippy("PUT", bucket, source.config));
      outcomes[Action] = put.ok ? "accepted" : put.error.code!;
      if (put.ok) {
        outcomes.read = await get(bucket, "a.txt").then(
          () => "copied",
          (error) => String(error.$metadata.httpStatusCode),
        );
      }
      await sippy("DELETE", bucket);
    }
    expect(outcomes).toEqual({
      "s3:GetObject*": "10063",
      "s3:ListBucket*": "accepted",
      read: "403",
    });
  },
);
