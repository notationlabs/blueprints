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

const hints = ["apac", "eeur", "enam", "weur", "wnam", "oc"] as const;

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

test("each location hint is stored and returned in uppercase", async () => {
  for (const hint of hints) {
    const name = bucketName(`loc-${hint}`);
    created.push(name);
    const bucket = await createBucket({
      account_id: accountId,
      name,
      locationHint: hint,
    });
    // The blueprint's values for `location` are lowercase, but the API returns
    // uppercase.
    expect(bucket.result.location as string).toBe(hint.toUpperCase());
    const got = await read(name);
    expect(got.result.location as string).toBe(hint.toUpperCase());
  }
});

test("an uppercase hint is accepted; an unknown or empty hint is refused", async () => {
  const upper = bucketName("loc-upper");
  created.push(upper);
  const accepted = await createWithHint(upper, "WNAM");
  expect(accepted.result.location).toBe("WNAM");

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
  expect(hints.map((h) => h.toUpperCase())).toContain(got.result.location);
});

test("create accepts auto in lowercase only, and R2 chooses one of the regions", async () => {
  const name = bucketName("loc-auto");
  created.push(name);
  const res = await createBucket({
    account_id: accountId,
    name,
    locationHint: "auto",
  });
  const regions = hints.map((h) => h.toUpperCase());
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
    locationHint: "apac",
  });
  expect(res.result.location as string).toBe("APAC");

  const plain = await updateBucket({
    account_id: accountId,
    bucket_name: name,
    "cf-r2-storage-class": "Standard",
  });
  expect(plain.result.location as string).toBe("APAC");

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
  expect(got.result.location as string).toBe("APAC");
});
