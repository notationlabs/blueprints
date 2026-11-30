import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import { accountId, bucketName, deleteBucket } from "./helpers.js";

const missing = bucketName("auth-none");
const refusedNames: string[] = [];

// The refused creates should make no bucket. This removes any that they made.
afterAll(async () => {
  for (const name of refusedNames) await deleteBucket(name);
});

async function call(
  method: string,
  url: string,
  headers: Record<string, string>,
  body?: unknown,
) {
  const response = await fetch(url, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await response.json()) as {
    success: boolean;
    errors: { code: number; message: string; documentation_url?: string }[];
  };
  return {
    status: response.status,
    success: json.success,
    errors: json.errors,
  };
}

const base = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets`;

// Each test sends its own create, so that it can check by itself that the
// refused create made no bucket.
function callsWithCreate(label: string) {
  const name = bucketName(label);
  refusedNames.push(name);
  const calls = [{ method: "POST", path: "", body: { name } }, ...reads];
  return { name, calls };
}

async function expectNoBucket(name: string) {
  const res = await call("GET", `${base}/${name}`, {
    Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
  });
  expect(res.status).toBe(404);
  expect(res.errors[0]?.code).toBe(10006);
}

const reads: { method: string; path: string; body?: unknown }[] = [
  { method: "GET", path: "" },
  { method: "GET", path: `/${missing}` },
  {
    method: "PATCH",
    path: `/${missing}`,
    body: { storage_class: "Standard" },
  },
  { method: "DELETE", path: `/${missing}` },
  { method: "GET", path: `/${missing}/cors` },
  { method: "GET", path: `/${missing}/lifecycle` },
  { method: "GET", path: `/${missing}/lock` },
  {
    method: "GET",
    path: `/${missing}/domains/managed`,
  },
];

test("calls with an invalid token are refused with 401 and code 10000, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-bad");
  for (const { method, path, body } of calls) {
    const token = randomBytes(20).toString("hex");
    const res = await call(
      method,
      base + path,
      { Authorization: `Bearer ${token}` },
      body,
    );
    expect(res.status).toBe(401);
    expect(res.success).toBe(false);
    expect(res.errors).toEqual([
      { code: 10000, message: "Authentication error" },
    ]);
  }
  await expectNoBucket(name);
});

test("calls with no Authorization header are refused with 400 and code 9106, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-none-hdr");
  for (const { method, path, body } of calls) {
    const res = await call(method, base + path, {}, body);
    expect(res.status).toBe(400);
    expect(res.success).toBe(false);
    expect(res.errors).toEqual([
      {
        code: 9106,
        message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      },
    ]);
  }
  await expectNoBucket(name);
});

test.each([
  { label: "list", path: "" },
  { label: "get", path: `/${missing}` },
])(
  "$label on an account the token cannot access is refused with 403 and code 10000",
  async ({ path }) => {
    const otherAccount = randomBytes(16).toString("hex");
    const res = await call(
      "GET",
      `https://api.cloudflare.com/client/v4/accounts/${otherAccount}/r2/buckets${path}`,
      { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    );
    expect(res.status).toBe(403);
    expect(res.success).toBe(false);
    // Unlike the 401 above, this error carries a documentation_url.
    expect(res.errors).toEqual([
      {
        code: 10000,
        message: "Authentication error",
        documentation_url: "https://developers.cloudflare.com/api/resources/r2",
      },
    ]);
  },
);
