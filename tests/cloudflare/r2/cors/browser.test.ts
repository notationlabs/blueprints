import { createHash, createHmac } from "node:crypto";
import { afterAll, describe, expect, test } from "vitest";
import {
  accountId,
  bucketCall,
  deleteObjects,
  makeBucket,
  putObject,
  removeBuckets,
} from "../helpers.ts";
import { pause, refused, s3Client } from "../rules-helpers.ts";

const origin = "https://a.example.com";
const host = `${accountId}.r2.cloudflarestorage.com`;

// A presigned S3 URL for a GET, signed at `signedAt` and valid for `seconds`.
async function presign(path: string, signedAt: Date, seconds: number) {
  const { accessKeyId, secretAccessKey } = await (
    await s3Client()
  ).config.credentials();
  const time = signedAt.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = time.slice(0, 8);
  const scope = `${day}/auto/s3/aws4_request`;
  const query = new URLSearchParams({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${accessKeyId}/${scope}`,
    "X-Amz-Date": time,
    "X-Amz-Expires": String(seconds),
    "X-Amz-SignedHeaders": "host",
  }).toString();
  const sha256 = (value: string) =>
    createHash("sha256").update(value).digest("hex");
  const hmac = (key: string | Buffer, value: string) =>
    createHmac("sha256", key).update(value).digest();
  const request = `GET\n${path}\n${query}\nhost:${host}\n\nhost\nUNSIGNED-PAYLOAD`;
  const key = [day, "auto", "s3", "aws4_request"].reduce<string | Buffer>(
    hmac,
    `AWS4${secretAccessKey}`,
  );
  const signature = hmac(
    key,
    `AWS4-HMAC-SHA256\n${time}\n${scope}\n${sha256(request)}`,
  ).toString("hex");
  return `https://${host}${path}?${query}&X-Amz-Signature=${signature}`;
}

async function answer(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const body = await response.text();
  return {
    status: response.status,
    origin: response.headers.get("access-control-allow-origin"),
    expose: response.headers.get("access-control-expose-headers"),
    code: /<Code>(\w+)<\/Code>/.exec(body)?.[1],
  };
}

const preflight = (url: string, from: string, header?: string) =>
  answer(url, {
    method: "OPTIONS",
    headers: {
      Origin: from,
      "Access-Control-Request-Method": "GET",
      ...(header && { "Access-Control-Request-Headers": header }),
    },
  });

describe("CORS for browsers on the S3 endpoint", () => {
  let name: string | undefined;
  afterAll(async () => {
    if (name) await deleteObjects(name, ["a.txt"]);
    await removeBuckets();
  });

  const object = async () => {
    if (!name) {
      name = await makeBucket("cors-browser");
      await putObject(name, "a.txt");
    }
    return `/${name}/a.txt`;
  };
  const allow = (rule: object) =>
    bucketCall("PUT", name!, "/cors", { body: { rules: [rule] } });
  // A change takes a while to reach every server.
  const settled = async (check: () => Promise<unknown>) => {
    await expect.poll(check, { timeout: 120_000, interval: 3_000 }).toBe(true);
    await pause(30_000);
  };

  test("a presigned URL returns CORS headers only once a policy allows the origin", async () => {
    const path = await object();
    const url = await presign(path, new Date(), 900);
    expect(await preflight(url, origin)).toMatchObject({
      status: 403,
      origin: null,
    });
    expect(await answer(url, { headers: { Origin: origin } })).toMatchObject({
      status: 200,
      origin: null,
    });
    await allow({
      allowed: { methods: ["GET"], origins: [origin], headers: ["x-a"] },
      exposeHeaders: ["ETag"],
    });
    await settled(
      async () => (await preflight(url, origin, "x-a")).origin === origin,
    );
    expect(await answer(url, { headers: { Origin: origin } })).toMatchObject({
      status: 200,
      origin,
      expose: "ETag",
    });
    expect(await answer(url, {})).toMatchObject({ status: 200, origin: null });
    expect((await preflight(url, origin, "x-b")).status).toBe(403);
  });

  test("an expired presigned URL is refused without CORS headers", async () => {
    const path = await object();
    await allow({ allowed: { methods: ["GET"], origins: [origin] } });
    const live = await presign(path, new Date(), 900);
    await settled(
      async () =>
        (await answer(live, { headers: { Origin: origin } })).origin === origin,
    );
    const hourAgo = new Date(Date.now() - 3_600_000);
    const expired = await presign(path, hourAgo, 60);
    expect(await answer(expired, { headers: { Origin: origin } })).toEqual({
      status: 403,
      origin: null,
      expose: null,
      code: "ExpiredRequest",
    });
  });

  test("a wildcard spans labels, and other origins must match exactly", async () => {
    const url = `https://${host}${await object()}`;
    await allow({
      allowed: {
        methods: ["GET"],
        origins: ["https://*.example.com", "https://exact.test"],
      },
    });
    await settled(
      async () =>
        (await preflight(url, "https://exact.test")).origin ===
        "https://exact.test",
    );
    const allowed = async (from: string) =>
      (await preflight(url, from)).origin === from;
    expect(await allowed("https://api.example.com")).toBe(true);
    expect(await allowed("https://a.b.example.com")).toBe(true);
    expect(await allowed("https://example.com")).toBe(false);
    expect(await allowed("http://api.example.com")).toBe(false);
    expect(await allowed("https://exact.test:8443")).toBe(false);
  });

  test("an empty allowed header is refused and the policy is kept", async () => {
    await object();
    const rules = [{ allowed: { methods: ["GET"], origins: [origin] } }];
    await bucketCall("PUT", name!, "/cors", { body: { rules } });
    await refused(
      allow({
        allowed: { methods: ["GET"], origins: [origin], headers: [""] },
      }),
      400,
      10040,
      "The JSON you provided was not well formed.",
    );
    expect((await bucketCall("GET", name!, "/cors")).result).toEqual({ rules });
  });
});
