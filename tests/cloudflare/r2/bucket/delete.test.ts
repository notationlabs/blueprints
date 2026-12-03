import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  deleteBucket,
  getBucket,
  getBucketCors,
  getBucketLifecycle,
  getBucketLock,
  getManagedDomain,
  getSippy,
  putBucketCors,
  putBucketLifecycle,
  putBucketLock,
  putManagedDomain,
  putSippy,
  type Location,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  settle,
} from "./helpers";
import { cleanUp, createR2Credentials, createS3Source } from "./sippy-fixtures";

const created = new Set<string>();

afterAll(async () => {
  try {
    for (const name of created) await removeBucket(name);
  } finally {
    await cleanUp();
  }
});

async function create(name: string, locationHint?: Location) {
  created.add(name);
  return settle(createBucket({ account_id: accountId, name, locationHint }));
}

const on = (name: string) => ({ account_id: accountId, bucket_name: name });

// The transport sends JSON, so an object upload with a raw body is made here.
async function putObject(bucket: string, key: string, data: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${key}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
      body: data,
    },
  );
  return response.status;
}

const notFound = {
  status: 404,
  body: expect.objectContaining({
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  }),
};

const errorsOf = (body: unknown) =>
  (body as { errors: { code: number; message: string }[] }).errors;

const blockedMessage =
  /^Bucket was deleted at (\S+); same-name recreation is blocked until (\S+)$/;

// After a delete, the same name can't be created again for 60 seconds. This
// waits until the time that the refusal names, then polls until create succeeds.
async function recreateAfterBlock(name: string, locationHint?: Location) {
  const refused = await failure(
    createBucket({ account_id: accountId, name, locationHint }),
  );
  expect(refused.status).toBe(409);
  expect(errorsOf(refused.body)).toHaveLength(1);
  expect(errorsOf(refused.body)[0]!.code).toBe(10073);
  const match = blockedMessage.exec(errorsOf(refused.body)[0]!.message);
  expect(match).not.toBeNull();
  const deletedAt = Date.parse(match![1]!);
  const blockedUntil = Date.parse(match![2]!);
  expect(blockedUntil - deletedAt).toBe(60_000);

  await sleep(Math.max(0, blockedUntil - Date.now()));
  for (let attempt = 0; ; attempt++) {
    const res = await create(name, locationHint);
    if (res.ok) {
      return { res: res.body, waitedMs: Date.now() - deletedAt };
    }
    expect(errorsOf(res.body)[0]!.code).toBe(10073);
    expect(attempt).toBeLessThan(15);
    await sleep(2000);
  }
}

test("deleting an empty bucket returns 200 with an empty result, and the bucket is gone at once", async () => {
  const name = bucketName("del-empty");
  expect((await create(name)).ok).toBe(true);

  const res = await deleteBucket(on(name));
  expect(res).toMatchObject({ success: true, errors: [], result: {} });

  expect(await failure(getBucket(on(name)))).toEqual(notFound);
});

test("deleting a bucket that holds an object is refused with 409 10008, and nothing is deleted", async () => {
  const name = bucketName("del-full");
  expect((await create(name)).ok).toBe(true);
  expect(await putObject(name, "k.txt", "hello")).toBe(200);

  const res = await failure(deleteBucket(on(name)));
  expect(res.status).toBe(409);
  expect(errorsOf(res.body)).toEqual([
    {
      code: 10008,
      message: `The bucket you tried to delete (${name}) is not empty (account ${accountId}).`,
    },
  ]);

  await getBucket(on(name));
  const list = await call<{ result: { key: string }[] }>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/objects",
    { path: on(name) },
  );
  expect(list.result.map((o) => o.key)).toEqual(["k.txt"]);
});

test("deleting a bucket that doesn't exist, or was just deleted, returns 404 10006", async () => {
  expect(await failure(deleteBucket(on(bucketName("del-none"))))).toEqual(
    notFound,
  );

  const name = bucketName("del-twice");
  expect((await create(name)).ok).toBe(true);
  await deleteBucket(on(name));
  expect(await failure(deleteBucket(on(name)))).toEqual(notFound);
});

// This is the only test that waits out the 60-second block on a deleted name.
test("a deleted name can be created again only after 60 seconds; the new bucket keeps the old location and lock rules, and has the default CORS, lifecycle, r2.dev and Sippy settings", async () => {
  const name = bucketName("del-reuse");
  created.add(name);
  const first = await createBucket({
    account_id: accountId,
    name,
    locationHint: "apac",
  });
  expect(first.result.location as string).toBe("APAC");

  await putBucketCors({
    ...on(name),
    rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }],
  });
  await putBucketLifecycle({
    ...on(name),
    rules: [
      {
        id: "expire",
        enabled: true,
        conditions: { prefix: "" },
        deleteObjectsTransition: {
          condition: { type: "Age", maxAge: 86400 },
        },
      },
    ],
  });
  await putBucketLock({
    ...on(name),
    rules: [
      {
        id: "lock30",
        enabled: true,
        prefix: "",
        condition: { type: "Age", maxAgeSeconds: 30 },
      },
    ],
  });
  const managed = await putManagedDomain({ ...on(name), enabled: true });
  expect(managed.result.enabled).toBe(true);
  const firstDomain = managed.result.domain;
  const firstBucketId = managed.result.bucketId;

  const source = await createS3Source();
  const r2 = await createR2Credentials(name);
  const sippy = await putSippy({
    ...on(name),
    source: {
      provider: "aws",
      bucket: source.bucket,
      region: source.region,
      accessKeyId: source.accessKeyId,
      secretAccessKey: source.secretAccessKey,
    },
    destination: {
      provider: "r2",
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
    },
  });
  expect(sippy.result.enabled).toBe(true);

  const res = await deleteBucket(on(name));
  expect(res).toMatchObject({ success: true, result: {} });

  // The create during the block and the create after it send another hint.
  const { res: second, waitedMs } = await recreateAfterBlock(name, "wnam");
  expect(second.success).toBe(true);
  expect(waitedMs).toBeGreaterThanOrEqual(60_000);
  expect(waitedMs).toBeLessThan(90_000);
  expect(second.result.location).toBe("APAC");
  expect((await getBucket(on(name))).result.location as string).toBe("APAC");

  const cors2 = await failure(getBucketCors(on(name)));
  expect(cors2.status).toBe(404);
  expect(errorsOf(cors2.body)).toEqual([
    { code: 10059, message: "The CORS configuration does not exist." },
  ]);

  const lifecycle2 = await getBucketLifecycle(on(name));
  expect(lifecycle2.result.rules).toEqual([
    {
      id: "Default Multipart Abort Rule",
      enabled: true,
      conditions: {},
      abortMultipartUploadsTransition: {
        condition: { type: "Age", maxAge: 604800 },
      },
    },
  ]);

  // The lock rules are not deleted with the bucket.
  const lock2 = await getBucketLock(on(name));
  expect(lock2.result.rules).toEqual([
    {
      id: "lock30",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 30 },
    },
  ]);

  const managed2 = await getManagedDomain(on(name));
  expect(managed2.result.enabled).toBe(false);
  expect(managed2.result.bucketId).not.toBe(firstBucketId);
  expect(managed2.result.domain).not.toBe(firstDomain);

  const sippy2 = await getSippy(on(name));
  expect(sippy2.result).toEqual({ enabled: false });
});
