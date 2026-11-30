import { test, expect, beforeAll, afterAll } from "vitest";
import { api, bucketName, deleteBucket } from "./helpers";

const name = bucketName("exists");
const eu = { "cf-r2-jurisdiction": "eu" };
const input = { name, locationHint: "enam", storageClass: "Standard" };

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
  const created = await api("POST", "", { body: input });
  expect(created.status).toBe(200);
  original = created.body.result;
});

afterAll(async () => {
  await deleteBucket(name, "default");
  await deleteBucket(name, "eu");
});

test("a second create with the same input is refused with 10004", async () => {
  expect(await api("POST", "", { body: input })).toMatchObject(alreadyOwned);
});

test("a second create with different input is refused and leaves the bucket unchanged", async () => {
  expect(
    await api("POST", "", {
      body: { ...input, storageClass: "InfrequentAccess" },
    }),
  ).toMatchObject(alreadyOwned);
  expect(
    await api("POST", "", { body: { ...input, locationHint: "weur" } }),
  ).toMatchObject(alreadyOwned);

  const after = await api("GET", `/${name}`);
  expect(after.body.result).toMatchObject({
    storage_class: "Standard",
    location: "ENAM",
    jurisdiction: "default",
    creation_date: original.creation_date,
  });
});

test("PUT /{bucket_name} for an existing name is refused with 10004", async () => {
  expect(await api("PUT", `/${name}`)).toMatchObject(alreadyOwned);
});

test("a name is unique per jurisdiction", async () => {
  const created = await api("POST", "", { body: { name }, headers: eu });
  expect(created.status).toBe(200);
  expect(created.body.result).toMatchObject({ name, jurisdiction: "eu" });

  const fromDefault = await api("GET", `/${name}`);
  expect(fromDefault.body.result).toMatchObject({
    jurisdiction: "default",
    location: "ENAM",
    creation_date: original.creation_date,
  });

  const fromEu = await api("GET", `/${name}`, { headers: eu });
  expect(fromEu.body.result).toMatchObject({ jurisdiction: "eu" });
  expect(fromEu.body.result.creation_date).not.toBe(original.creation_date);
});
