import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { BucketLocationHint } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
  removeBucket,
} from "../client.ts";

const created: string[] = [];

afterAll(async () => {
  await Promise.all(created.map((name) => removeBucket(name)));
});

const regions = ["APAC", "EEUR", "ENAM", "WEUR", "WNAM", "OC"] as const;

// Sends a location hint that the types refuse.
function createWithHint(name: string, locationHint: string) {
  return r2.createBucket({
    account_id: accountId,
    name,
    locationHint: locationHint as BucketLocationHint,
  });
}

const invalidRegion = {
  kind: "invalid input",
  code: "10044",
  status: 400,
  message:
    "The region name '{location_hint}' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto",
};

const read = (name: string) =>
  r2.getBucket({ account_id: accountId, bucket_name: name });

test("create accepts auto in lowercase only, and R2 chooses one of the regions", async () => {
  const name = bucketName("loc-auto");
  created.push(name);
  const res = await r2.createBucket({
    account_id: accountId,
    name,
    locationHint: "auto",
  });
  expect(regions).toContain(res.location);
  const got = await read(name);
  expect(got.location).toBe(res.location);

  // Unlike the regions, `auto` isn't accepted in uppercase.
  const upper = bucketName("loc-auto-up");
  created.push(upper);
  const refused = await failure(createWithHint(upper, "AUTO"));
  expectError(refused, CloudflareInvalidInputError, invalidRegion);
});

test("an eu bucket ignores a location hint outside the eu", async () => {
  const name = bucketName("loc-eu");
  const at = { account_id: accountId, "cf-r2-jurisdiction": "eu" } as const;
  try {
    const made = await r2.createBucket({ ...at, name, locationHint: "wnam" });
    expect(made.location).toBeOneOf(["EEUR", "WEUR"]);
    const got = await r2.getBucket({ ...at, bucket_name: name });
    expect(got).toMatchObject({ jurisdiction: "eu", location: made.location });
  } finally {
    await removeBucket(name, "eu");
  }
});

// Which outcome a name gets isn't predictable, so the test recreates several.
test("a deleted name created again with another hint can take the new hint or keep the old location", async () => {
  const again = ["weur", "wnam"].flatMap((hint) =>
    Array.from({ length: 6 }, () => ({ hint, name: bucketName("loc-again") })),
  );
  for (const { name } of again) {
    created.push(name);
    expect((await createWithHint(name, "apac")).location).toBe("APAC");
  }
  for (const { name } of again)
    await r2.deleteBucket({ account_id: accountId, bucket_name: name });
  // The names are blocked for 60 seconds.
  await sleep(65_000);
  const outcomes = new Set<string>();
  for (const { hint, name } of again) {
    const { location } = await createWithHint(name, hint);
    expect((await read(name)).location).toBe(location);
    expect(["APAC", hint.toUpperCase()]).toContain(location);
    outcomes.add(location === "APAC" ? "kept" : "moved");
  }
  expect(outcomes).toEqual(new Set(["kept", "moved"]));
}, 180_000);
