import { test, expect, afterAll } from "vitest";
import { setTimeout as sleep } from "node:timers/promises";
import {
  createBucket,
  getBucket,
  getBucketCors,
  getBucketLifecycle,
  getBucketLock,
  getLocalUploads,
  getManagedDomain,
  listBuckets,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  errorsOf,
  failure,
  removeBucket,
  settle,
} from "./helpers.js";

const name = bucketName("cr");
const missing = bucketName("cr-missing");

afterAll(async () => {
  await removeBucket(name);
});

const BUCKET_FIELDS = [
  "creation_date",
  "jurisdiction",
  "location",
  "name",
  "storage_class",
];
const ISO_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

type Settled = Awaited<ReturnType<typeof settle<any>>>;

interface Poll {
  attempts: number;
  ms: number;
  response: Settled;
}

// Repeats a read until `done` holds, and records how many calls it took and
// how many milliseconds after `start` the deciding response arrived.
async function poll(
  read: () => Promise<unknown>,
  start: number,
  done: (r: Settled) => boolean,
): Promise<Poll> {
  for (let attempts = 1; ; attempts++) {
    const response = await settle(read());
    if (done(response) || attempts === 20) {
      return { attempts, ms: Date.now() - start, response };
    }
    await sleep(500);
  }
}

const notMissing = (r: Settled) => {
  if (r.ok) return true;
  const errors = errorsOf(r.body);
  return typeof errors === "string" || !errors.some((e) => e.code === 10006);
};

const onName = { account_id: accountId, bucket_name: name };

test("a bucket created with only a name can be read at once", async () => {
  const before = await listBuckets({
    account_id: accountId,
    name_contains: name,
  });
  expect(before.result.buckets).toEqual([]);

  const created = await createBucket({ account_id: accountId, name });
  const start = Date.now();
  expect(created.success).toBe(true);
  const bucket = created.result;
  expect(Object.keys(bucket).sort()).toEqual(BUCKET_FIELDS);
  expect(bucket.name).toBe(name);
  expect(bucket.creation_date).toMatch(ISO_MS);
  // The OpenAPI enum for location is lowercase, but the API returns uppercase.
  expect(["WNAM", "ENAM", "WEUR", "EEUR", "APAC", "OC"]).toContain(
    bucket.location,
  );
  expect(bucket.storage_class).toBe("Standard");
  expect(bucket.jurisdiction).toBe("default");

  const [get, cors, lifecycle, lock, managed, localUploads, list] =
    await Promise.all([
      poll(() => getBucket(onName), start, notMissing),
      poll(() => getBucketCors(onName), start, notMissing),
      poll(() => getBucketLifecycle(onName), start, notMissing),
      poll(() => getBucketLock(onName), start, notMissing),
      poll(() => getManagedDomain(onName), start, notMissing),
      poll(() => getLocalUploads(onName), start, notMissing),
      poll(
        () => listBuckets({ account_id: accountId, name_contains: name }),
        start,
        (r) =>
          r.ok &&
          r.body.result.buckets.some((b: { name: string }) => b.name === name),
      ),
    ]);

  // Every read settles on its first call: none returns 10006 after create.
  for (const p of [get, cors, lifecycle, lock, managed, localUploads, list]) {
    expect(p.attempts).toBe(1);
  }

  expect(get.response.ok).toBe(true);
  expect(get.response.body.result).toEqual(bucket);
  for (const p of [lifecycle, lock, managed, localUploads, list]) {
    expect(p.response.ok).toBe(true);
  }
  expect(list.response.body.result.buckets).toEqual([
    { name, creation_date: bucket.creation_date },
  ]);
});

test("reads of a bucket that does not exist", async () => {
  const get = await failure(
    getBucket({ account_id: accountId, bucket_name: missing }),
  );
  expect(get.status).toBe(404);
  expect(get.body).toEqual(
    expect.objectContaining({
      errors: [
        { code: 10006, message: "The specified bucket does not exist." },
      ],
    }),
  );

  const list = await listBuckets({
    account_id: accountId,
    name_contains: missing,
  });
  expect(list.success).toBe(true);
  expect(list.result).toEqual({ buckets: [] });
});
