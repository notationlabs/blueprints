import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  call,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
  CloudflareUnavailableError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { BucketLocation } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  putObject,
  r2,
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

async function create(name: string, locationHint?: BucketLocation) {
  created.add(name);
  return settle(r2.createBucket({ account_id: accountId, name, locationHint }));
}

const on = (name: string) => ({ account_id: accountId, bucket_name: name });

const notFound = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

const blocked = {
  kind: "retry",
  code: "10073",
  status: 409,
  message:
    "Bucket was deleted at {deleted_at}; same-name recreation is blocked until {blocked_until}",
};

const blockedMessage =
  /^Bucket was deleted at (\S+); same-name recreation is blocked until (\S+)$/;

// After a delete, the same name can't be created again for 60 seconds. This
// waits until the time that the refusal names, then polls until create succeeds.
async function recreateAfterBlock(name: string, locationHint?: BucketLocation) {
  const refused = await failure(
    r2.createBucket({ account_id: accountId, name, locationHint }),
  );
  expectError(refused, CloudflareUnavailableError, blocked);
  expect((refused.body as { errors: unknown[] }).errors).toHaveLength(1);
  const match = blockedMessage.exec(refused.message);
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
    expectError(res.error, CloudflareUnavailableError, blocked);
    expect(attempt).toBeLessThan(15);
    await sleep(2000);
  }
}

test("deleting an empty bucket returns 200 with an empty result, and the bucket is gone at once", async () => {
  const name = bucketName("del-empty");
  expect((await create(name)).ok).toBe(true);

  const res = await r2.deleteBucket(on(name));
  expect(res).toMatchObject({ success: true, errors: [], result: {} });

  expectError(
    await failure(r2.getBucket(on(name))),
    CloudflareNotFoundError,
    notFound,
  );
});

test("deleting a bucket that holds an object is refused with 409 10008, and nothing is deleted", async () => {
  const name = bucketName("del-full");
  expect((await create(name)).ok).toBe(true);
  await putObject(name, "k.txt", "hello");

  const error = await failure(r2.deleteBucket(on(name)));
  expectError(error, CloudflarePreconditionError, {
    kind: "refused",
    code: "10008",
    status: 409,
    message:
      "The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).",
    callMayHaveApplied: false,
  });
  expect(error.message).toBe(
    `The bucket you tried to delete (${name}) is not empty (account ${accountId}).`,
  );

  await r2.getBucket(on(name));
  const list = await call<{ result: { key: string }[] }>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/objects",
    { path: on(name) },
  );
  expect(list.result.map((o) => o.key)).toEqual(["k.txt"]);
});

test("deleting a bucket that doesn't exist, or was just deleted, returns 404 10006", async () => {
  expectError(
    await failure(r2.deleteBucket(on(bucketName("del-none")))),
    CloudflareNotFoundError,
    notFound,
  );

  const name = bucketName("del-twice");
  expect((await create(name)).ok).toBe(true);
  await r2.deleteBucket(on(name));
  expectError(
    await failure(r2.deleteBucket(on(name))),
    CloudflareNotFoundError,
    notFound,
  );
});

// This is the only test that waits out the 60-second block on a deleted name.
test("a deleted name can be created again only after 60 seconds; the new bucket keeps the old location, and has the default CORS, lifecycle, lock, r2.dev and Sippy settings", async () => {
  const name = bucketName("del-reuse");
  created.add(name);
  const first = await r2.createBucket({
    account_id: accountId,
    name,
    locationHint: "APAC",
  });
  expect(first.result.location).toBe("APAC");

  await r2.putBucketCors({
    ...on(name),
    rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }],
  });
  await r2.putBucketLifecycle({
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
  await r2.putBucketLock({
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
  const managed = await r2.putManagedDomain({ ...on(name), enabled: true });
  expect(managed.result.enabled).toBe(true);
  const firstDomain = managed.result.domain;
  const firstBucketId = managed.result.bucketId;

  const source = await createS3Source();
  const credentials = await createR2Credentials(name);
  const sippy = await r2.putSippy({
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
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
  expect(sippy.result.enabled).toBe(true);

  const res = await r2.deleteBucket(on(name));
  expect(res).toMatchObject({ success: true, result: {} });

  // The create during the block and the create after it send another hint.
  const { res: second, waitedMs } = await recreateAfterBlock(name, "WNAM");
  expect(second.success).toBe(true);
  expect(waitedMs).toBeGreaterThanOrEqual(60_000);
  expect(waitedMs).toBeLessThan(90_000);
  expect(second.result.location).toBe("APAC");
  expect((await r2.getBucket(on(name))).result.location).toBe("APAC");

  const cors2 = await failure(r2.getBucketCors(on(name)));
  expectError(cors2, CloudflarePreconditionError, {
    kind: "refused",
    code: "10059",
    status: 404,
    message: "The CORS configuration does not exist.",
  });

  const lifecycle2 = await r2.getBucketLifecycle(on(name));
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

  // The lock rules are deleted with the bucket. Until 2026-11-29 they were
  // kept, and the new bucket had them.
  const lock2 = await r2.getBucketLock(on(name));
  expect(lock2.result.rules).toEqual([]);

  const managed2 = await r2.getManagedDomain(on(name));
  expect(managed2.result.enabled).toBe(false);
  expect(managed2.result.bucketId).not.toBe(firstBucketId);
  expect(managed2.result.domain).not.toBe(firstDomain);

  const sippy2 = await r2.getSippy(on(name));
  expect(sippy2.result).toEqual({ enabled: false });
});
