import { test, expect, afterAll } from "vitest";
import { accountId, api, bucketName, client, deleteBucket } from "./helpers";

const created: string[] = [];

afterAll(async () => {
  for (const name of created) await deleteBucket(name);
});

const hints = ["apac", "eeur", "enam", "weur", "wnam", "oc"] as const;

test("each location hint is stored and returned in uppercase", async () => {
  for (const hint of hints) {
    const name = bucketName(`loc-${hint}`);
    created.push(name);
    const bucket = await client.r2.buckets.create({
      account_id: accountId,
      name,
      locationHint: hint,
    });
    // The SDK types `location` as lowercase, but the API returns uppercase.
    expect(bucket.location as string).toBe(hint.toUpperCase());
    const got = await client.r2.buckets.get(name, { account_id: accountId });
    expect(got.location as string).toBe(hint.toUpperCase());
  }
});

test("an uppercase hint is accepted; an unknown or empty hint is refused", async () => {
  const upper = bucketName("loc-upper");
  created.push(upper);
  const accepted = await api("POST", "", {
    body: { name: upper, locationHint: "WNAM" },
  });
  expect(accepted.status).toBe(200);
  expect(accepted.body.result.location).toBe("WNAM");

  for (const hint of ["xx", ""]) {
    const name = bucketName("loc-bad");
    created.push(name);
    const refused = await api("POST", "", {
      body: { name, locationHint: hint },
    });
    expect(refused.status).toBe(400);
    expect(refused.body.errors).toEqual([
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
  const res = await api("POST", "", { body: { name } });
  expect(res.status).toBe(200);
  // The value depends on where the caller is. From the test machine it was WEUR.
  const got = await api("GET", `/${name}`);
  expect(hints.map((h) => h.toUpperCase())).toContain(got.body.result.location);
});

test("create accepts auto in lowercase only, and R2 chooses one of the regions", async () => {
  const name = bucketName("loc-auto");
  created.push(name);
  const res = await api("POST", "", { body: { name, locationHint: "auto" } });
  expect(res.status).toBe(200);
  const regions = hints.map((h) => h.toUpperCase());
  expect(regions).toContain(res.body.result.location);
  const got = await api("GET", `/${name}`);
  expect(got.body.result.location).toBe(res.body.result.location);

  // Unlike the regions, `auto` isn't accepted in uppercase.
  const upper = bucketName("loc-auto-up");
  created.push(upper);
  const refused = await api("POST", "", {
    body: { name: upper, locationHint: "AUTO" },
  });
  expect(refused.status).toBe(400);
  expect(refused.body.errors).toEqual([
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
  const res = await api("POST", "", { body: { name, locationHint: "apac" } });
  expect(res.body.result.location).toBe("APAC");

  const headers = { "cf-r2-storage-class": "Standard" };
  const plain = await api("PATCH", `/${name}`, { headers });
  expect(plain.status).toBe(200);
  expect(plain.body.result.location).toBe("APAC");

  // The body field is ignored, not refused.
  const withHint = await api("PATCH", `/${name}`, {
    headers,
    body: { locationHint: "wnam" },
  });
  expect(withHint.status).toBe(200);
  expect(withHint.body.result.location).toBe("APAC");

  const got = await api("GET", `/${name}`);
  expect(got.body.result.location).toBe("APAC");
});
