import { test, expect, beforeAll, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
  CloudflareQuotaExceededError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { PutBucketLockInput } from "../../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  bucketName,
  errorsOf,
  expectError,
  failure,
  putObject,
  r2,
  removeBucket,
} from "./helpers";

const made: string[] = [];
let bucket: string;

beforeAll(async () => {
  bucket = bucketName("lock");
  made.push(bucket);
  await r2.createBucket({ account_id: accountId, name: bucket });
});

afterAll(async () => {
  for (const name of made) await removeBucket(name);
});

const on = (name: string) => ({ account_id: accountId, bucket_name: name });

function putRules(name: string, rules: PutBucketLockInput["rules"]) {
  return r2.putBucketLock({ ...on(name), rules });
}

// Sends rules that the types refuse. The client sends `rules` as it is given.
function putBody(name: string, body: object) {
  return r2.putBucketLock({ ...on(name), ...body } as never);
}

async function getRules(name: string): Promise<unknown[]> {
  return (await r2.getBucketLock(on(name))).result.rules;
}

const OBJECT =
  "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/objects/{key}";

const malformed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};

test("a new bucket has no lock rules", async () => {
  const res = await r2.getBucketLock(on(bucket));
  expect(res.result).toEqual({ rules: [] });
});

test("GET returns the rules sorted by id, with omitted prefix absent and dates in UTC ISO form", async () => {
  const put = await putRules(bucket, [
    {
      id: "c",
      enabled: true,
      prefix: "c/",
      condition: { type: "Age", maxAgeSeconds: 86400 },
    },
    {
      id: "a",
      enabled: false,
      condition: { type: "Date", date: "2030-01-01T12:34:56.789+02:00" },
    },
    {
      id: "b",
      enabled: true,
      prefix: "b/",
      condition: { type: "Indefinite" },
    },
  ]);
  // The PUT response lists only id and enabled, in the order sent.
  expect(put.result).toEqual({
    rules: [
      { id: "c", enabled: true },
      { id: "a", enabled: false },
      { id: "b", enabled: true },
    ],
  });

  // Read immediately after the PUT: no lag was seen.
  expect(await getRules(bucket)).toEqual([
    {
      id: "a",
      enabled: false,
      condition: { type: "Date", date: "2030-01-01T10:34:56.789Z" },
    },
    {
      id: "b",
      enabled: true,
      prefix: "b/",
      condition: { type: "Indefinite" },
    },
    {
      id: "c",
      enabled: true,
      prefix: "c/",
      condition: { type: "Age", maxAgeSeconds: 86400 },
    },
  ]);

  await putRules(bucket, [
    { id: "d", enabled: true, condition: { type: "Date", date: "2030-01-01" } },
  ]);
  expect(await getRules(bucket)).toEqual([
    {
      id: "d",
      enabled: true,
      condition: { type: "Date", date: "2030-01-01T00:00:00.000Z" },
    },
  ]);
});

test("PUT replaces all rules, PUT [] clears them, and DELETE /lock removes them", async () => {
  await putRules(bucket, [
    { id: "x", enabled: true, prefix: "x/", condition: { type: "Indefinite" } },
    { id: "y", enabled: true, prefix: "y/", condition: { type: "Indefinite" } },
  ]);
  const one = await putRules(bucket, [
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);
  expect(one.success).toBe(true);
  expect(await getRules(bucket)).toEqual([
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);

  const cleared = await putRules(bucket, []);
  expect(cleared.result).toEqual({ rules: [] });
  expect(await getRules(bucket)).toEqual([]);

  await putRules(bucket, [
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);
  const deleted = await r2.deleteBucketLock(on(bucket));
  expect(deleted.success).toBe(true);
  expect(deleted.result).toEqual({});
  expect(await getRules(bucket)).toEqual([]);
});

test("PUT refuses malformed rules with 10040", async () => {
  const bad: unknown[] = [
    { enabled: true, condition: { type: "Indefinite" } },
    { id: "x", condition: { type: "Indefinite" } },
    { id: "x", enabled: true },
    { id: "x", enabled: true, condition: { type: "Age" } },
    { id: "x", enabled: true, condition: { type: "Age", maxAgeSeconds: 0 } },
    { id: "x", enabled: true, condition: { type: "Age", maxAgeSeconds: -1 } },
    { id: "x", enabled: true, condition: { type: "Forever" } },
    { id: "x", enabled: true, condition: { maxAgeSeconds: 60 } },
    { id: "x", enabled: true, condition: { type: "Date" } },
  ];
  for (const rule of bad) {
    expectError(
      await failure(putBody(bucket, { rules: [rule] })),
      CloudflareInvalidInputError,
      malformed,
    );
  }
  // A body without `rules`.
  expectError(
    await failure(putBody(bucket, {})),
    CloudflareInvalidInputError,
    malformed,
  );
  expect(await getRules(bucket)).toEqual([]);
});

test("PUT accepts two rules with the same id, and the last one sent is kept", async () => {
  const res = await putRules(bucket, [
    { id: "x", enabled: true, prefix: "x/", condition: { type: "Indefinite" } },
    {
      id: "x",
      enabled: false,
      prefix: "y/",
      condition: { type: "Indefinite" },
    },
  ]);
  // The PUT response lists both rules, but GET returns only one.
  expect(res.result).toEqual({
    rules: [
      { id: "x", enabled: true },
      { id: "x", enabled: false },
    ],
  });
  expect(await getRules(bucket)).toEqual([
    {
      id: "x",
      enabled: false,
      prefix: "y/",
      condition: { type: "Indefinite" },
    },
  ]);
  await putRules(bucket, []);
});

test("PUT accepts 1000 rules and refuses 1001", async () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `r${i}`,
      enabled: true,
      prefix: `p${i}/`,
      condition: { type: "Indefinite" as const },
    }));
  expectError(
    await failure(putRules(bucket, many(1001))),
    CloudflareQuotaExceededError,
    {
      kind: "quota",
      code: "10068",
      status: 400,
      message:
        "The maximum number of bucket lock rules has been exceeded for this bucket.",
    },
  );

  expect((await putRules(bucket, many(1000))).success).toBe(true);
  const rules = (await getRules(bucket)) as { id: string }[];
  expect(rules).toHaveLength(1000);
  // The sort is by string, so r10 comes before r2.
  expect(rules.slice(0, 4).map((r) => r.id)).toEqual([
    "r0",
    "r1",
    "r10",
    "r100",
  ]);
  await putRules(bucket, []);
});

test("a lock rule blocks deleting a matching object, and so deleting the bucket", async () => {
  const name = bucketName("lockobj");
  made.push(name);
  await r2.createBucket({ account_id: accountId, name });
  const lock = await putRules(name, [
    {
      id: "age",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 20 },
    },
  ]);
  expect(lock.success).toBe(true);
  expect(await getRules(name)).toEqual([
    {
      id: "age",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 20 },
    },
  ]);
  await putObject(name, "k.txt", "x");

  const object = { path: { ...on(name), key: "k.txt" } };
  // The refusal comes with HTTP 200; only the body says it failed. No
  // blueprint describes objects, so the test reads Cloudflare's answer itself.
  const locked = await failure(call(OBJECT, object));
  expect(locked.status).toBe(200);
  expect(errorsOf(locked.body)).toEqual([
    { code: 10069, message: "The object is locked by the bucket policy." },
  ]);

  expectError(
    await failure(r2.deleteBucket(on(name))),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10008",
      status: 409,
      message:
        "The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).",
      callMayHaveApplied: false,
    },
  );

  expect((await putRules(name, [])).success).toBe(true);
  const retry = await call(OBJECT, object);
  expect(retry.success).toBe(true);
  expect(retry.result).toEqual({ key: "k.txt" });
});

test("the lock endpoints return 404 with 10006 for a bucket that doesn't exist", async () => {
  const ghost = bucketName("nope");
  const missing = {
    kind: "not found",
    code: "10006",
    status: 404,
    message: "The specified bucket does not exist.",
  };
  expectError(
    await failure(r2.getBucketLock(on(ghost))),
    CloudflareNotFoundError,
    missing,
  );
  expectError(
    await failure(putRules(ghost, [])),
    CloudflareNotFoundError,
    missing,
  );
  expectError(
    await failure(r2.deleteBucketLock(on(ghost))),
    CloudflareNotFoundError,
    missing,
  );
});
