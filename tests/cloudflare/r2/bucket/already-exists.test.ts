import { test, expect, beforeAll, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import { accountId, bucketName, failure, r2, removeBucket } from "./helpers";

const name = bucketName("exists");
const eu = { "cf-r2-jurisdiction": "eu" } as const;
const input = {
  account_id: accountId,
  name,
  locationHint: "ENAM",
  storageClass: "Standard",
} as const;
const onName = { account_id: accountId, bucket_name: name };

// The docs list 10073 BucketConflict for a taken name. The API returns 10004
// when the name is taken by a bucket in the same account.
const alreadyOwned = {
  kind: "already exists",
  code: "10004",
  status: 409,
  message: "The bucket you tried to create already exists, and you own it.",
  callMayHaveApplied: false,
};

// The error of the create's blueprint that the create failed with.
const createError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.createBucket);

let original: { creation_date: string };

beforeAll(async () => {
  const created = await r2.createBucket(input);
  original = created.result;
});

afterAll(async () => {
  await removeBucket(name, "default");
  await removeBucket(name, "eu");
});

test("a second create with the same input is refused with 10004", async () => {
  expect(await createError(r2.createBucket(input))).toEqual(alreadyOwned);
});

test("a second create with different input is refused and leaves the bucket unchanged", async () => {
  expect(
    await createError(
      r2.createBucket({ ...input, storageClass: "InfrequentAccess" }),
    ),
  ).toEqual(alreadyOwned);
  expect(
    await createError(r2.createBucket({ ...input, locationHint: "WEUR" })),
  ).toEqual(alreadyOwned);

  const after = await r2.getBucket(onName);
  expect(after.result).toMatchObject({
    storage_class: "Standard",
    location: "ENAM",
    jurisdiction: "default",
    creation_date: original.creation_date,
  });
});

test("PUT /{bucket_name} for an existing name is refused with 10004", async () => {
  expect(matchError(await failure(r2.putBucket(onName)), r2.putBucket)).toEqual(
    alreadyOwned,
  );
});

test("a name is unique per jurisdiction", async () => {
  const created = await r2.createBucket({ account_id: accountId, name, ...eu });
  expect(created.result).toMatchObject({ name, jurisdiction: "eu" });

  const fromDefault = await r2.getBucket(onName);
  expect(fromDefault.result).toMatchObject({
    jurisdiction: "default",
    location: "ENAM",
    creation_date: original.creation_date,
  });

  const fromEu = await r2.getBucket({ ...onName, ...eu });
  expect(fromEu.result).toMatchObject({ jurisdiction: "eu" });
  expect(fromEu.result.creation_date).not.toBe(original.creation_date);
});
