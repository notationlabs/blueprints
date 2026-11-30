import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  api,
  bucketName,
  client,
  deleteBucket,
  type ApiResponse,
} from "./helpers.js";

const made: string[] = [];
let bucket: string;

beforeAll(async () => {
  bucket = bucketName("lock");
  made.push(bucket);
  await client.r2.buckets.create({ account_id: accountId, name: bucket });
});

afterAll(async () => {
  for (const name of made) await deleteBucket(name);
});

async function upload(name: string, key: string): Promise<number> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${name}/objects/${key}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "text/plain",
      },
      body: "x",
    },
  );
  await response.text();
  return response.status;
}

function putRules(name: string, rules: unknown[]): Promise<ApiResponse> {
  return api("PUT", `/${name}/lock`, { body: { rules } });
}

async function getRules(name: string): Promise<unknown[]> {
  const res = await api("GET", `/${name}/lock`);
  expect(res.status).toBe(200);
  return res.body.result.rules;
}

function refusal(res: ApiResponse) {
  return { status: res.status, errors: res.body.errors };
}

const malformed = {
  status: 400,
  errors: [
    { code: 10040, message: "The JSON you provided was not well formed." },
  ],
};

test("a new bucket has no lock rules", async () => {
  const res = await api("GET", `/${bucket}/lock`);
  expect(res.status).toBe(200);
  expect(res.body.result).toEqual({ rules: [] });
});

test("GET returns the rules sorted by id, with omitted prefix absent and dates in UTC ISO form", async () => {
  const put = await putRules(bucket, [
    {
      id: "c",
      enabled: true,
      prefix: "c/",
      condition: { type: "Age", maxAgeSeconds: 86400 },
    },
    {
      id: "a",
      enabled: false,
      condition: { type: "Date", date: "2030-01-01T12:34:56.789+02:00" },
    },
    {
      id: "b",
      enabled: true,
      prefix: "b/",
      condition: { type: "Indefinite" },
    },
  ]);
  expect(put.status).toBe(200);
  // The PUT response lists only id and enabled, in the order sent.
  expect(put.body.result).toEqual({
    rules: [
      { id: "c", enabled: true },
      { id: "a", enabled: false },
      { id: "b", enabled: true },
    ],
  });

  // Read immediately after the PUT: no lag was seen.
  expect(await getRules(bucket)).toEqual([
    {
      id: "a",
      enabled: false,
      condition: { type: "Date", date: "2030-01-01T10:34:56.789Z" },
    },
    {
      id: "b",
      enabled: true,
      prefix: "b/",
      condition: { type: "Indefinite" },
    },
    {
      id: "c",
      enabled: true,
      prefix: "c/",
      condition: { type: "Age", maxAgeSeconds: 86400 },
    },
  ]);

  await putRules(bucket, [
    { id: "d", enabled: true, condition: { type: "Date", date: "2030-01-01" } },
  ]);
  expect(await getRules(bucket)).toEqual([
    {
      id: "d",
      enabled: true,
      condition: { type: "Date", date: "2030-01-01T00:00:00.000Z" },
    },
  ]);
});

test("PUT replaces all rules, PUT [] clears them, and DELETE /lock removes them", async () => {
  await putRules(bucket, [
    { id: "x", enabled: true, prefix: "x/", condition: { type: "Indefinite" } },
    { id: "y", enabled: true, prefix: "y/", condition: { type: "Indefinite" } },
  ]);
  const one = await putRules(bucket, [
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);
  expect(one.status).toBe(200);
  expect(await getRules(bucket)).toEqual([
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);

  const cleared = await putRules(bucket, []);
  expect(cleared.status).toBe(200);
  expect(cleared.body.result).toEqual({ rules: [] });
  expect(await getRules(bucket)).toEqual([]);

  await putRules(bucket, [
    { id: "z", enabled: true, prefix: "z/", condition: { type: "Indefinite" } },
  ]);
  const deleted = await api("DELETE", `/${bucket}/lock`);
  expect(deleted.status).toBe(200);
  expect(deleted.body.success).toBe(true);
  expect(deleted.body.result).toEqual({});
  expect(await getRules(bucket)).toEqual([]);
});

test("PUT refuses malformed rules with 10040", async () => {
  const bad: unknown[] = [
    { enabled: true, condition: { type: "Indefinite" } },
    { id: "x", condition: { type: "Indefinite" } },
    { id: "x", enabled: true },
    { id: "x", enabled: true, condition: { type: "Age" } },
    { id: "x", enabled: true, condition: { type: "Age", maxAgeSeconds: 0 } },
    { id: "x", enabled: true, condition: { type: "Age", maxAgeSeconds: -1 } },
    { id: "x", enabled: true, condition: { type: "Forever" } },
    { id: "x", enabled: true, condition: { maxAgeSeconds: 60 } },
    { id: "x", enabled: true, condition: { type: "Date" } },
  ];
  for (const rule of bad) {
    expect(refusal(await putRules(bucket, [rule]))).toEqual(malformed);
  }
  // A body without `rules`.
  expect(refusal(await api("PUT", `/${bucket}/lock`, { body: {} }))).toEqual(
    malformed,
  );
  expect(await getRules(bucket)).toEqual([]);
});

test("PUT accepts two rules with the same id, and the last one sent is kept", async () => {
  const res = await putRules(bucket, [
    { id: "x", enabled: true, prefix: "x/", condition: { type: "Indefinite" } },
    {
      id: "x",
      enabled: false,
      prefix: "y/",
      condition: { type: "Indefinite" },
    },
  ]);
  expect(res.status).toBe(200);
  // The PUT response lists both rules, but GET returns only one.
  expect(res.body.result).toEqual({
    rules: [
      { id: "x", enabled: true },
      { id: "x", enabled: false },
    ],
  });
  expect(await getRules(bucket)).toEqual([
    {
      id: "x",
      enabled: false,
      prefix: "y/",
      condition: { type: "Indefinite" },
    },
  ]);
  await putRules(bucket, []);
});

test("PUT accepts 1000 rules and refuses 1001", async () => {
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `r${i}`,
      enabled: true,
      prefix: `p${i}/`,
      condition: { type: "Indefinite" },
    }));
  expect(refusal(await putRules(bucket, many(1001)))).toEqual({
    status: 400,
    errors: [
      {
        code: 10068,
        message:
          "The maximum number of bucket lock rules has been exceeded for this bucket.",
      },
    ],
  });

  expect((await putRules(bucket, many(1000))).status).toBe(200);
  const rules = (await getRules(bucket)) as { id: string }[];
  expect(rules).toHaveLength(1000);
  // The sort is by string, so r10 comes before r2.
  expect(rules.slice(0, 4).map((r) => r.id)).toEqual([
    "r0",
    "r1",
    "r10",
    "r100",
  ]);
  await putRules(bucket, []);
});

test("a lock rule blocks deleting a matching object, and so deleting the bucket", async () => {
  const name = bucketName("lockobj");
  made.push(name);
  await client.r2.buckets.create({ account_id: accountId, name });
  const lock = await putRules(name, [
    {
      id: "age",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 20 },
    },
  ]);
  expect(lock.status).toBe(200);
  expect(await getRules(name)).toEqual([
    {
      id: "age",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 20 },
    },
  ]);
  expect(await upload(name, "k.txt")).toBe(200);

  const delObject = await api("DELETE", `/${name}/objects/k.txt`);
  // The refusal comes with HTTP 200; only the body says it failed.
  expect(delObject.status).toBe(200);
  expect(delObject.body.success).toBe(false);
  expect(delObject.body.errors).toEqual([
    { code: 10069, message: "The object is locked by the bucket policy." },
  ]);

  const delBucket = await api("DELETE", `/${name}`);
  expect(refusal(delBucket)).toEqual({
    status: 409,
    errors: [
      {
        code: 10008,
        message: `The bucket you tried to delete (${name}) is not empty (account ${accountId}).`,
      },
    ],
  });

  expect((await putRules(name, [])).status).toBe(200);
  const retry = await api("DELETE", `/${name}/objects/k.txt`);
  expect(retry.status).toBe(200);
  expect(retry.body.success).toBe(true);
  expect(retry.body.result).toEqual({ key: "k.txt" });
});

test("the lock endpoints return 404 with 10006 for a bucket that doesn't exist", async () => {
  const ghost = bucketName("nope");
  const missing = {
    status: 404,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
  };
  expect(refusal(await api("GET", `/${ghost}/lock`))).toEqual(missing);
  expect(refusal(await putRules(ghost, []))).toEqual(missing);
  expect(refusal(await api("DELETE", `/${ghost}/lock`))).toEqual(missing);
});
