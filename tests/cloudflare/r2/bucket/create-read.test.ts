import { test, expect, afterAll } from "vitest";
import { setTimeout as sleep } from "node:timers/promises";
import { api, bucketName, deleteBucket, type ApiResponse } from "./helpers.js";

const name = bucketName("cr");
const missing = bucketName("cr-missing");

afterAll(async () => {
  await deleteBucket(name);
});

const BUCKET_FIELDS = [
  "creation_date",
  "jurisdiction",
  "location",
  "name",
  "storage_class",
];
const ISO_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

interface Poll {
  attempts: number;
  ms: number;
  response: ApiResponse;
}

// Repeats a GET until `done` holds, and records how many calls it took and
// how many milliseconds after `start` the deciding response arrived.
async function poll(
  path: string,
  start: number,
  done: (r: ApiResponse) => boolean,
): Promise<Poll> {
  for (let attempts = 1; ; attempts++) {
    const response = await api("GET", path);
    if (done(response) || attempts === 20) {
      return { attempts, ms: Date.now() - start, response };
    }
    await sleep(500);
  }
}

const notMissing = (r: ApiResponse) =>
  !r.body.errors?.some((e) => e.code === 10006);

test("a bucket created with only a name can be read at once", async () => {
  const before = await api("GET", `?name_contains=${name}`);
  expect(before.body.result.buckets).toEqual([]);

  const created = await api("POST", "", { body: { name } });
  const start = Date.now();
  expect(created.status).toBe(200);
  expect(created.body.success).toBe(true);
  const bucket = created.body.result;
  expect(Object.keys(bucket).sort()).toEqual(BUCKET_FIELDS);
  expect(bucket.name).toBe(name);
  expect(bucket.creation_date).toMatch(ISO_MS);
  // The OpenAPI enum for location is lowercase, but the API returns uppercase.
  expect(["WNAM", "ENAM", "WEUR", "EEUR", "APAC", "OC"]).toContain(
    bucket.location,
  );
  expect(bucket.storage_class).toBe("Standard");
  expect(bucket.jurisdiction).toBe("default");

  const [get, cors, lifecycle, lock, managed, localUploads, list] =
    await Promise.all([
      poll(`/${name}`, start, notMissing),
      poll(`/${name}/cors`, start, notMissing),
      poll(`/${name}/lifecycle`, start, notMissing),
      poll(`/${name}/lock`, start, notMissing),
      poll(`/${name}/domains/managed`, start, notMissing),
      poll(`/${name}/local-uploads`, start, notMissing),
      poll(`?name_contains=${name}`, start, (r) =>
        r.body.result?.buckets?.some((b: { name: string }) => b.name === name),
      ),
    ]);

  // Every read settles on its first call: none returns 10006 after create.
  for (const p of [get, cors, lifecycle, lock, managed, localUploads, list]) {
    expect(p.attempts).toBe(1);
  }

  expect(get.response.status).toBe(200);
  expect(get.response.body.result).toEqual(bucket);
  for (const p of [lifecycle, lock, managed, localUploads, list]) {
    expect(p.response.status).toBe(200);
  }
  expect(list.response.body.result.buckets).toEqual([
    { name, creation_date: bucket.creation_date },
  ]);
});

test("reads of a bucket that does not exist", async () => {
  const get = await api("GET", `/${missing}`);
  expect(get.status).toBe(404);
  expect(get.body.errors).toEqual([
    { code: 10006, message: "The specified bucket does not exist." },
  ]);

  const list = await api("GET", `?name_contains=${missing}`);
  expect(list.status).toBe(200);
  expect(list.body.success).toBe(true);
  expect(list.body.result).toEqual({ buckets: [] });
});
