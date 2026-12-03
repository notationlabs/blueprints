import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import type { CallOptions } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createBucket,
  deleteBucket,
  getBucket,
  getBucketCors,
  getBucketLifecycle,
  getBucketLock,
  getManagedDomain,
  listBuckets,
  updateBucket,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  accountId,
  bucketName,
  failure,
  removeBucket,
  type Failure,
} from "./helpers.js";

const errorsOf = (f: Failure) =>
  typeof f.body === "string" ? f.body : f.body.errors;

const missing = bucketName("auth-none");
const refusedNames: string[] = [];

// The refused creates should make no bucket. This removes any that they made.
afterAll(async () => {
  for (const name of refusedNames) await removeBucket(name);
});

type Send = (options: CallOptions) => Promise<unknown>;

const onMissing = { account_id: accountId, bucket_name: missing };

const reads: Send[] = [
  (o) => listBuckets({ account_id: accountId }, o),
  (o) => getBucket(onMissing, o),
  (o) => updateBucket({ ...onMissing, "cf-r2-storage-class": "Standard" }, o),
  (o) => deleteBucket(onMissing, o),
  (o) => getBucketCors(onMissing, o),
  (o) => getBucketLifecycle(onMissing, o),
  (o) => getBucketLock(onMissing, o),
  (o) => getManagedDomain(onMissing, o),
];

// Each test sends its own create, so that it can check by itself that the
// refused create made no bucket.
function callsWithCreate(label: string) {
  const name = bucketName(label);
  refusedNames.push(name);
  const create: Send = (o) => createBucket({ account_id: accountId, name }, o);
  return { name, calls: [create, ...reads] };
}

async function expectNoBucket(name: string) {
  const res = await failure(
    getBucket({ account_id: accountId, bucket_name: name }),
  );
  expect(res.status).toBe(404);
  expect(errorsOf(res)).toMatchObject([{ code: 10006 }]);
}

test("calls with an invalid token are refused with 401 and code 10000, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-bad");
  for (const send of calls) {
    const token = randomBytes(20).toString("hex");
    const res = await failure(send({ token }));
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false });
    expect(errorsOf(res)).toEqual([
      { code: 10000, message: "Authentication error" },
    ]);
  }
  await expectNoBucket(name);
});

test("calls with no Authorization header are refused with 400 and code 9106, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-none-hdr");
  for (const send of calls) {
    // The transport sends no Authorization header for an empty token.
    const res = await failure(send({ token: "" }));
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false });
    expect(errorsOf(res)).toEqual([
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
  async ({ label }) => {
    const otherAccount = randomBytes(16).toString("hex");
    const res = await failure(
      label === "list"
        ? listBuckets({ account_id: otherAccount })
        : getBucket({ account_id: otherAccount, bucket_name: missing }),
    );
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false });
    // Unlike the 401 above, this error carries a documentation_url.
    expect(errorsOf(res)).toEqual([
      {
        code: 10000,
        message: "Authentication error",
        documentation_url: "https://developers.cloudflare.com/api/resources/r2",
      },
    ]);
  },
);
