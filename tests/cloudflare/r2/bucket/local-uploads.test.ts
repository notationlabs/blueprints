import { test, expect, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
  removeBucket,
} from "./helpers";

const created: [string, BucketJurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of created) {
    await removeBucket(name, jurisdiction);
  }
});

const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
};
const noSuchBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};
const notInJurisdiction = {
  kind: "refused",
  code: "10080",
  status: 403,
  message: "Local uploads is not available for this jurisdiction.",
};

const getResult = (enabled: boolean) => ({ enabled });

// A successful PUT returns an empty result, not the new setting.
const putResult = {};

test("local uploads are off by default and a PUT turns them on and off", async () => {
  const name = bucketName("lup");
  await r2.createBucket({ account_id: accountId, name });
  created.push([name, "default"]);
  const bucket = { account_id: accountId, bucket_name: name };

  expect(await r2.getLocalUploads(bucket)).toEqual(getResult(false));
  // A successful GET has no `errors` or `messages`, unlike other R2 responses.
  expect(
    await call(
      "GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
      { path: bucket },
    ),
  ).toEqual({ success: true, result: { enabled: false } });

  expect(await r2.putLocalUploads({ ...bucket, enabled: true })).toEqual(
    putResult,
  );
  // The next GET already shows the change.
  expect(await r2.getLocalUploads(bucket)).toEqual(getResult(true));

  expect(await r2.putLocalUploads({ ...bucket, enabled: false })).toEqual(
    putResult,
  );
  expect(await r2.getLocalUploads(bucket)).toEqual(getResult(false));

  // A missing `enabled` and a string `enabled` get the same refusal. The types
  // refuse both, and the client sends `enabled` as it is given.
  expectError(
    await failure(r2.putLocalUploads(bucket as never)),
    CloudflareInvalidInputError,
    notWellFormed,
  );
  expectError(
    await failure(r2.putLocalUploads({ ...bucket, enabled: "yes" } as never)),
    CloudflareInvalidInputError,
    notWellFormed,
  );
});

test("local uploads can't be set on an eu bucket but can be read", async () => {
  const name = bucketName("lup-eu");
  await r2.createBucket({
    account_id: accountId,
    name,
    "cf-r2-jurisdiction": "eu",
  });
  created.push([name, "eu"]);
  const bucket = {
    account_id: accountId,
    bucket_name: name,
    "cf-r2-jurisdiction": "eu" as const,
  };

  expect(await r2.getLocalUploads(bucket)).toEqual(getResult(false));
  expectError(
    await failure(r2.putLocalUploads({ ...bucket, enabled: true })),
    CloudflarePreconditionError,
    notInJurisdiction,
  );
  // Turning it off, which is the current value, is refused too.
  expectError(
    await failure(r2.putLocalUploads({ ...bucket, enabled: false })),
    CloudflarePreconditionError,
    notInJurisdiction,
  );
  expect(await r2.getLocalUploads(bucket)).toEqual(getResult(false));
});

test("local uploads of a bucket that doesn't exist are refused with 404", async () => {
  const name = bucketName("lup-none");
  const bucket = { account_id: accountId, bucket_name: name };
  expectError(
    await failure(r2.getLocalUploads(bucket)),
    CloudflareNotFoundError,
    noSuchBucket,
  );
  expectError(
    await failure(r2.putLocalUploads({ ...bucket, enabled: true })),
    CloudflareNotFoundError,
    noSuchBucket,
  );
  // The jurisdiction check comes before the bucket lookup.
  expectError(
    await failure(
      r2.putLocalUploads({
        ...bucket,
        "cf-r2-jurisdiction": "eu",
        enabled: true,
      }),
    ),
    CloudflarePreconditionError,
    notInJurisdiction,
  );
});
