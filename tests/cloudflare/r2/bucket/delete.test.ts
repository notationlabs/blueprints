import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import { api, accountId, bucketName, deleteBucket } from "./helpers";
import { cleanUp, createR2Credentials, createS3Source } from "./sippy-fixtures";

const created = new Set<string>();

afterAll(async () => {
  try {
    for (const name of created) await deleteBucket(name);
  } finally {
    await cleanUp();
  }
});

async function create(name: string, locationHint?: string) {
  created.add(name);
  return api("POST", "", { body: { name, locationHint } });
}

// The helper's `api` sends JSON, so an object upload with a raw body is made here.
async function putObject(bucket: string, key: string, data: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${key}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
      body: data,
    },
  );
  return response.status;
}

const notFound = {
  success: false,
  errors: [{ code: 10006, message: "The specified bucket does not exist." }],
};

const blockedMessage =
  /^Bucket was deleted at (\S+); same-name recreation is blocked until (\S+)$/;

// After a delete, the same name can't be created again for 60 seconds. This
// waits until the time that the refusal names, then polls until create succeeds.
async function recreateAfterBlock(name: string, locationHint?: string) {
  const refused = await api("POST", "", { body: { name, locationHint } });
  expect(refused.status).toBe(409);
  expect(refused.body.errors).toHaveLength(1);
  expect(refused.body.errors[0]!.code).toBe(10073);
  const match = blockedMessage.exec(refused.body.errors[0]!.message);
  expect(match).not.toBeNull();
  const deletedAt = Date.parse(match![1]!);
  const blockedUntil = Date.parse(match![2]!);
  expect(blockedUntil - deletedAt).toBe(60_000);

  await sleep(Math.max(0, blockedUntil - Date.now()));
  for (let attempt = 0; ; attempt++) {
    const res = await create(name, locationHint);
    if (res.status === 200) {
      return { res, waitedMs: Date.now() - deletedAt };
    }
    expect(res.body.errors[0]!.code).toBe(10073);
    expect(attempt).toBeLessThan(15);
    await sleep(2000);
  }
}

test("deleting an empty bucket returns 200 with an empty result, and the bucket is gone at once", async () => {
  const name = bucketName("del-empty");
  expect((await create(name)).status).toBe(200);

  const res = await api("DELETE", `/${name}`);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ success: true, errors: [], result: {} });

  const get = await api("GET", `/${name}`);
  expect(get.status).toBe(404);
  expect(get.body).toMatchObject(notFound);
});

test("deleting a bucket that holds an object is refused with 409 10008, and nothing is deleted", async () => {
  const name = bucketName("del-full");
  expect((await create(name)).status).toBe(200);
  expect(await putObject(name, "k.txt", "hello")).toBe(200);

  const res = await api("DELETE", `/${name}`);
  expect(res.status).toBe(409);
  expect(res.body.errors).toEqual([
    {
      code: 10008,
      message: `The bucket you tried to delete (${name}) is not empty (account ${accountId}).`,
    },
  ]);

  expect((await api("GET", `/${name}`)).status).toBe(200);
  const list = await api("GET", `/${name}/objects`);
  expect(list.body.result.map((o: { key: string }) => o.key)).toEqual([
    "k.txt",
  ]);
});

test("deleting a bucket that doesn't exist, or was just deleted, returns 404 10006", async () => {
  const missing = await api("DELETE", `/${bucketName("del-none")}`);
  expect(missing.status).toBe(404);
  expect(missing.body).toMatchObject(notFound);

  const name = bucketName("del-twice");
  expect((await create(name)).status).toBe(200);
  expect((await api("DELETE", `/${name}`)).status).toBe(200);
  const again = await api("DELETE", `/${name}`);
  expect(again.status).toBe(404);
  expect(again.body).toMatchObject(notFound);
});

// This is the only test that waits out the 60-second block on a deleted name.
test("a deleted name can be created again only after 60 seconds; the new bucket keeps the old location and lock rules, and has the default CORS, lifecycle, r2.dev and Sippy settings", async () => {
  const name = bucketName("del-reuse");
  const first = await create(name, "apac");
  expect(first.status).toBe(200);
  expect(first.body.result.location).toBe("APAC");

  const cors = await api("PUT", `/${name}/cors`, {
    body: { rules: [{ allowed: { methods: ["GET"], origins: ["*"] } }] },
  });
  expect(cors.status).toBe(200);
  const lifecycle = await api("PUT", `/${name}/lifecycle`, {
    body: {
      rules: [
        {
          id: "expire",
          enabled: true,
          conditions: { prefix: "" },
          deleteObjectsTransition: {
            condition: { type: "Age", maxAge: 86400 },
          },
        },
      ],
    },
  });
  expect(lifecycle.status).toBe(200);
  const lock = await api("PUT", `/${name}/lock`, {
    body: {
      rules: [
        {
          id: "lock30",
          enabled: true,
          prefix: "",
          condition: { type: "Age", maxAgeSeconds: 30 },
        },
      ],
    },
  });
  expect(lock.status).toBe(200);
  const managed = await api("PUT", `/${name}/domains/managed`, {
    body: { enabled: true },
  });
  expect(managed.status).toBe(200);
  expect(managed.body.result.enabled).toBe(true);
  const firstDomain: string = managed.body.result.domain;
  const firstBucketId: string = managed.body.result.bucketId;

  const source = await createS3Source();
  const r2 = await createR2Credentials(name);
  const sippy = await api("PUT", `/${name}/sippy`, {
    body: {
      source: {
        provider: "aws",
        bucket: source.bucket,
        region: source.region,
        accessKeyId: source.accessKeyId,
        secretAccessKey: source.secretAccessKey,
      },
      destination: {
        provider: "r2",
        accessKeyId: r2.accessKeyId,
        secretAccessKey: r2.secretAccessKey,
      },
    },
  });
  expect(sippy.status).toBe(200);
  expect(sippy.body.result.enabled).toBe(true);

  const res = await api("DELETE", `/${name}`);
  expect(res.status).toBe(200);
  expect(res.body).toMatchObject({ success: true, result: {} });

  // The create during the block and the create after it send another hint.
  const { res: second, waitedMs } = await recreateAfterBlock(name, "wnam");
  expect(second.body.success).toBe(true);
  expect(waitedMs).toBeGreaterThanOrEqual(60_000);
  expect(waitedMs).toBeLessThan(90_000);
  expect(second.body.result.location).toBe("APAC");
  expect((await api("GET", `/${name}`)).body.result.location).toBe("APAC");

  const cors2 = await api("GET", `/${name}/cors`);
  expect(cors2.status).toBe(404);
  expect(cors2.body.errors).toEqual([
    { code: 10059, message: "The CORS configuration does not exist." },
  ]);

  const lifecycle2 = await api("GET", `/${name}/lifecycle`);
  expect(lifecycle2.status).toBe(200);
  expect(lifecycle2.body.result.rules).toEqual([
    {
      id: "Default Multipart Abort Rule",
      enabled: true,
      conditions: {},
      abortMultipartUploadsTransition: {
        condition: { type: "Age", maxAge: 604800 },
      },
    },
  ]);

  // The lock rules are not deleted with the bucket.
  const lock2 = await api("GET", `/${name}/lock`);
  expect(lock2.status).toBe(200);
  expect(lock2.body.result.rules).toEqual([
    {
      id: "lock30",
      enabled: true,
      prefix: "",
      condition: { type: "Age", maxAgeSeconds: 30 },
    },
  ]);

  const managed2 = await api("GET", `/${name}/domains/managed`);
  expect(managed2.status).toBe(200);
  expect(managed2.body.result.enabled).toBe(false);
  expect(managed2.body.result.bucketId).not.toBe(firstBucketId);
  expect(managed2.body.result.domain).not.toBe(firstDomain);

  const sippy2 = await api("GET", `/${name}/sippy`);
  expect(sippy2.status).toBe(200);
  expect(sippy2.body.result).toEqual({ enabled: false });
});
