import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  type S3Client,
} from "@aws-sdk/client-s3";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  deleteObjects,
  makeBucket,
  removeBuckets,
  settle,
} from "../helpers.ts";
import { makeSource, r2Client, readSippy, sippy } from "./setup.ts";

const objects = { "a.txt": "first", "b.txt": "second", "c.txt": "third" };
let source: Awaited<ReturnType<typeof makeSource>>;
let r2: S3Client;
const buckets: string[] = [];

beforeAll(async () => {
  source = await makeSource(objects);
  r2 = await r2Client();
}, 180_000);
afterAll(async () => {
  for (const bucket of buckets) {
    await settle(sippy("DELETE", bucket));
    await deleteObjects(bucket, Object.keys(objects));
  }
  await removeBuckets();
  await source?.remove();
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
const status = (promise: Promise<unknown>) =>
  promise.then(
    () => 200,
    (error) => error.$metadata.httpStatusCode as number,
  );

test("a read of a missing object copies it from the source, a HEAD doesn't, and a deleted copy is copied again", async () => {
  const bucket = await enabledBucket();
  const head = await r2.send(
    new HeadObjectCommand({ Bucket: bucket, Key: "b.txt" }),
  );
  expect(head.ContentLength).toBe(6);
  expect(await stored(bucket)).toEqual([]);
  expect(await get(bucket, "a.txt")).toBe("first");
  await expect.poll(() => stored(bucket)).toEqual(["a.txt"]);
  await r2.send(new DeleteObjectCommand({ Bucket: bucket, Key: "a.txt" }));
  expect(await stored(bucket)).toEqual([]);
  expect(await get(bucket, "a.txt")).toBe("first");
  await expect.poll(() => stored(bucket)).toEqual(["a.txt"]);

  await sippy("DELETE", bucket);
  expect(await get(bucket, "a.txt")).toBe("first");
  // The HEAD of b.txt didn't copy it, even some seconds later.
  expect(await status(get(bucket, "b.txt"))).toBe(404);
  expect(await stored(bucket)).toEqual(["a.txt"]);
});

test(
  "when the source key is deactivated, the read still shows Sippy enabled and reads of uncopied objects are denied",
  { timeout: 180_000 },
  async () => {
    const bucket = await enabledBucket();
    expect(await get(bucket, "a.txt")).toBe("first");
    await expect.poll(() => stored(bucket)).toEqual(["a.txt"]);
    const before = await readSippy(bucket);
    await source.setKeyStatus("Inactive");
    try {
      // AWS takes some seconds to refuse the key. A read before then would
      // copy the object, so this can't poll.
      await new Promise((done) => setTimeout(done, 30_000));
      expect(await status(get(bucket, "c.txt"))).toBe(403);
      expect(await status(get(bucket, "b.txt"))).toBe(403);
      expect(await get(bucket, "a.txt")).toBe("first");
      expect(await readSippy(bucket)).toEqual(before);
    } finally {
      await source.setKeyStatus("Active");
    }
  },
);
