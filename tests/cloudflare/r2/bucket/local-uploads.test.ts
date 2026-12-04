import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  getLocalUploads,
  putLocalUploads,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  type BucketJurisdiction,
} from "./helpers";

const created: [string, BucketJurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of created) {
    await removeBucket(name, jurisdiction);
  }
});

const refusal = (status: number, code: number, message: string) => ({
  status,
  body: {
    success: false,
    errors: [{ code, message }],
    messages: [],
    result: null,
  },
});

const notWellFormed = refusal(
  400,
  10040,
  "The JSON you provided was not well formed.",
);
const noSuchBucket = refusal(
  404,
  10006,
  "The specified bucket does not exist.",
);
const notInJurisdiction = refusal(
  403,
  10080,
  "Local uploads is not available for this jurisdiction.",
);

// A successful GET has no `errors` or `messages`, unlike other R2 responses.
const getResult = (enabled: boolean) => ({
  success: true,
  result: { enabled },
});

// A successful PUT returns an empty result, not the new setting.
const putResult = { success: true, errors: [], messages: [], result: {} };

const PUT = "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads";

test("local uploads are off by default and a PUT turns them on and off", async () => {
  const name = bucketName("lup");
  await createBucket({ account_id: accountId, name });
  created.push([name, "default"]);
  const bucket = { account_id: accountId, bucket_name: name };

  expect(await getLocalUploads(bucket)).toEqual(getResult(false));

  expect(await putLocalUploads({ ...bucket, enabled: true })).toEqual(
    putResult,
  );
  // The next GET already shows the change.
  expect(await getLocalUploads(bucket)).toEqual(getResult(true));

  expect(await putLocalUploads({ ...bucket, enabled: false })).toEqual(
    putResult,
  );
  expect(await getLocalUploads(bucket)).toEqual(getResult(false));

  // A missing `enabled` and a string `enabled` get the same refusal. The types
  // refuse both, so the test calls the transport.
  const path = { account_id: accountId, bucket_name: name };
  expect(await failure(call(PUT, { path, body: {} }))).toEqual(notWellFormed);
  expect(await failure(call(PUT, { path, body: { enabled: "yes" } }))).toEqual(
    notWellFormed,
  );
});

test("local uploads can't be set on an eu bucket but can be read", async () => {
  const name = bucketName("lup-eu");
  await createBucket({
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

  expect(await getLocalUploads(bucket)).toEqual(getResult(false));
  expect(await failure(putLocalUploads({ ...bucket, enabled: true }))).toEqual(
    notInJurisdiction,
  );
  // Turning it off, which is the current value, is refused too.
  expect(await failure(putLocalUploads({ ...bucket, enabled: false }))).toEqual(
    notInJurisdiction,
  );
  expect(await getLocalUploads(bucket)).toEqual(getResult(false));
});

test("local uploads of a bucket that doesn't exist are refused with 404", async () => {
  const name = bucketName("lup-none");
  const bucket = { account_id: accountId, bucket_name: name };
  expect(await failure(getLocalUploads(bucket))).toEqual(noSuchBucket);
  expect(await failure(putLocalUploads({ ...bucket, enabled: true }))).toEqual(
    noSuchBucket,
  );
  // The jurisdiction check comes before the bucket lookup.
  expect(
    await failure(
      putLocalUploads({ ...bucket, "cf-r2-jurisdiction": "eu", enabled: true }),
    ),
  ).toEqual(notInJurisdiction);
});
