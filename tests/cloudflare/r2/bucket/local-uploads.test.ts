import { test, expect, afterAll } from "vitest";
import {
  accountId,
  api,
  bucketName,
  client,
  deleteBucket,
  type Jurisdiction,
} from "./helpers";

const created: [string, Jurisdiction][] = [];

afterAll(async () => {
  for (const [name, jurisdiction] of created) {
    await deleteBucket(name, jurisdiction);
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
  status: 200,
  body: { success: true, result: { enabled } },
});

// A successful PUT returns an empty result, not the new setting.
const putResult = {
  status: 200,
  body: { success: true, errors: [], messages: [], result: {} },
};

test("local uploads are off by default and a PUT turns them on and off", async () => {
  const name = bucketName("lup");
  await client.r2.buckets.create({ account_id: accountId, name });
  created.push([name, "default"]);

  expect(await api("GET", `/${name}/local-uploads`)).toEqual(getResult(false));

  expect(
    await api("PUT", `/${name}/local-uploads`, { body: { enabled: true } }),
  ).toEqual(putResult);
  // The next GET already shows the change.
  expect(await api("GET", `/${name}/local-uploads`)).toEqual(getResult(true));

  expect(
    await api("PUT", `/${name}/local-uploads`, { body: { enabled: false } }),
  ).toEqual(putResult);
  expect(await api("GET", `/${name}/local-uploads`)).toEqual(getResult(false));

  // A missing `enabled` and a string `enabled` get the same refusal.
  expect(await api("PUT", `/${name}/local-uploads`, { body: {} })).toEqual(
    notWellFormed,
  );
  expect(
    await api("PUT", `/${name}/local-uploads`, { body: { enabled: "yes" } }),
  ).toEqual(notWellFormed);
});

test("local uploads can't be set on an eu bucket but can be read", async () => {
  const name = bucketName("lup-eu");
  await client.r2.buckets.create({
    account_id: accountId,
    name,
    "cf-r2-jurisdiction": "eu",
  });
  created.push([name, "eu"]);
  const headers = { "cf-r2-jurisdiction": "eu" };

  expect(await api("GET", `/${name}/local-uploads`, { headers })).toEqual(
    getResult(false),
  );
  expect(
    await api("PUT", `/${name}/local-uploads`, {
      body: { enabled: true },
      headers,
    }),
  ).toEqual(notInJurisdiction);
  // Turning it off, which is the current value, is refused too.
  expect(
    await api("PUT", `/${name}/local-uploads`, {
      body: { enabled: false },
      headers,
    }),
  ).toEqual(notInJurisdiction);
  expect(await api("GET", `/${name}/local-uploads`, { headers })).toEqual(
    getResult(false),
  );
});

test("local uploads of a bucket that doesn't exist are refused with 404", async () => {
  const name = bucketName("lup-none");
  expect(await api("GET", `/${name}/local-uploads`)).toEqual(noSuchBucket);
  expect(
    await api("PUT", `/${name}/local-uploads`, { body: { enabled: true } }),
  ).toEqual(noSuchBucket);
  // The jurisdiction check comes before the bucket lookup.
  expect(
    await api("PUT", `/${name}/local-uploads`, {
      body: { enabled: true },
      headers: { "cf-r2-jurisdiction": "eu" },
    }),
  ).toEqual(notInJurisdiction);
});
