import { test, expect, beforeAll, afterAll } from "vitest";
import {
  createBucket,
  getBucket,
  putBucket,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, failure, removeBucket } from "./helpers";

const name = bucketName("exists");
const eu = { "cf-r2-jurisdiction": "eu" } as const;
const input = {
  account_id: accountId,
  name,
  locationHint: "enam",
  storageClass: "Standard",
} as const;
const onName = { account_id: accountId, bucket_name: name };

// The docs list 10073 BucketConflict for a taken name. The API returns 10004
// when the name is taken by a bucket in the same account.
const alreadyOwned = {
  status: 409,
  body: expect.objectContaining({
    success: false,
    errors: [
      {
        code: 10004,
        message:
          "The bucket you tried to create already exists, and you own it.",
      },
    ],
  }),
};

let original: { creation_date: string };

beforeAll(async () => {
  const created = await createBucket(input);
  original = created.result;
});

afterAll(async () => {
  await removeBucket(name, "default");
  await removeBucket(name, "eu");
});

test("a second create with the same input is refused with 10004", async () => {
  expect(await failure(createBucket(input))).toMatchObject(alreadyOwned);
});

test("a second create with different input is refused and leaves the bucket unchanged", async () => {
  expect(
    await failure(createBucket({ ...input, storageClass: "InfrequentAccess" })),
  ).toMatchObject(alreadyOwned);
  expect(
    await failure(createBucket({ ...input, locationHint: "weur" })),
  ).toMatchObject(alreadyOwned);

  const after = await getBucket(onName);
  expect(after.result).toMatchObject({
    storage_class: "Standard",
    location: "ENAM",
    jurisdiction: "default",
    creation_date: original.creation_date,
  });
});

test("PUT /{bucket_name} for an existing name is refused with 10004", async () => {
  expect(await failure(putBucket(onName))).toMatchObject(alreadyOwned);
});

test("a name is unique per jurisdiction", async () => {
  const created = await createBucket({ account_id: accountId, name, ...eu });
  expect(created.result).toMatchObject({ name, jurisdiction: "eu" });

  const fromDefault = await getBucket(onName);
  expect(fromDefault.result).toMatchObject({
    jurisdiction: "default",
    location: "ENAM",
    creation_date: original.creation_date,
  });

  const fromEu = await getBucket({ ...onName, ...eu });
  expect(fromEu.result).toMatchObject({ jurisdiction: "eu" });
  expect(fromEu.result.creation_date).not.toBe(original.creation_date);
});
