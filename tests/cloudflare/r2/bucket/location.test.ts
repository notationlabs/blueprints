import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  getBucket,
  updateBucket,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId, bucketName, failure, removeBucket } from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await removeBucket(name);
});

const regions = ["APAC", "EEUR", "ENAM", "WEUR", "WNAM", "OC"] as const;

const CREATE = "POST /accounts/{account_id}/r2/buckets";

// Sends a location hint that the types refuse.
function createWithHint(name: string, locationHint: string) {
  return call<{ result: { location: string } }>(CREATE, {
    path: { account_id: accountId },
    body: { name, locationHint },
  });
}

const read = (name: string) =>
  getBucket({ account_id: accountId, bucket_name: name });

const errorsOf = (body: unknown) => (body as { errors: unknown[] }).errors;

test("each region is accepted as a hint in uppercase and in lowercase, and is stored and returned in uppercase", async () => {
  for (const region of regions) {
    const upper = bucketName(`loc-${region.toLowerCase()}`);
    created.push(upper);
    const bucket = await createBucket({
      account_id: accountId,
      name: upper,
      locationHint: region,
    });
    expect(bucket.result.location).toBe(region);
    expect((await read(upper)).result.location).toBe(region);

    // The types refuse a lowercase hint, so it goes through the transport.
    const lower = bucketName(`loc-${region.toLowerCase()}`);
    created.push(lower);
    const fromLower = await createWithHint(lower, region.toLowerCase());
    expect(fromLower.result.location).toBe(region);
    expect((await read(lower)).result.location).toBe(region);
  }
});

test("an unknown or empty hint is refused", async () => {
  for (const hint of ["xx", ""]) {
    const name = bucketName("loc-bad");
    created.push(name);
    const refused = await failure(createWithHint(name, hint));
    expect(refused.status).toBe(400);
    expect(errorsOf(refused.body)).toEqual([
      {
        code: 10044,
        message: `The region name '${hint}' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto`,
      },
    ]);
  }
});

test("without a hint, a location is still assigned", async () => {
  const name = bucketName("loc-none");
  created.push(name);
  await createBucket({ account_id: accountId, name });
  // The value depends on where the caller is. From the test machine it was WEUR.
  const got = await read(name);
  expect(regions).toContain(got.result.location);
});

test("create accepts auto in lowercase only, and R2 chooses one of the regions", async () => {
  const name = bucketName("loc-auto");
  created.push(name);
  const res = await createBucket({
    account_id: accountId,
    name,
    locationHint: "auto",
  });
  expect(regions).toContain(res.result.location);
  const got = await read(name);
  expect(got.result.location).toBe(res.result.location);

  // Unlike the regions, `auto` isn't accepted in uppercase.
  const upper = bucketName("loc-auto-up");
  created.push(upper);
  const refused = await failure(createWithHint(upper, "AUTO"));
  expect(refused.status).toBe(400);
  expect(errorsOf(refused.body)).toEqual([
    {
      code: 10044,
      message:
        "The region name 'AUTO' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto",
    },
  ]);
});

test("PATCH does not change the location", async () => {
  const name = bucketName("loc-patch");
  created.push(name);
  const res = await createBucket({
    account_id: accountId,
    name,
    locationHint: "APAC",
  });
  expect(res.result.location).toBe("APAC");

  const plain = await updateBucket({
    account_id: accountId,
    bucket_name: name,
    "cf-r2-storage-class": "Standard",
  });
  expect(plain.result.location).toBe("APAC");

  // The body field is ignored, not refused. The PATCH has no body in the
  // blueprint, so the test sends it through the transport.
  const withHint = await call<{ result: { location: string } }>(
    "PATCH /accounts/{account_id}/r2/buckets/{bucket_name}",
    {
      path: { account_id: accountId, bucket_name: name },
      header: { "cf-r2-storage-class": "Standard" },
      body: { locationHint: "wnam" },
    },
  );
  expect(withHint.result.location).toBe("APAC");

  const got = await read(name);
  expect(got.result.location).toBe("APAC");
});
