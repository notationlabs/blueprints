import { randomBytes } from "node:crypto";
import { test, expect, afterAll } from "vitest";
import {
  CloudflareNotFoundError,
  CloudflarePermissionError,
} from "../../../blueprints/cloudflare/transport.ts";
import { R2 } from "../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
  removeBucket,
} from "./client.ts";

const missing = bucketName("auth-none");
const refusedNames: string[] = [];

// The refused creates should make no bucket. This removes any that they made.
afterAll(async () => {
  for (const name of refusedNames) await removeBucket(name);
});

type Send = (client: R2) => Promise<unknown>;

const onMissing = { account_id: accountId, bucket_name: missing };

const reads: Send[] = [
  (c) => c.listBuckets({ account_id: accountId }),
  (c) => c.getBucket(onMissing),
  (c) => c.updateBucket({ ...onMissing, "cf-r2-storage-class": "Standard" }),
  (c) => c.deleteBucket(onMissing),
  (c) => c.getBucketCors(onMissing),
  (c) => c.getBucketLifecycle(onMissing),
  (c) => c.getBucketLock(onMissing),
  (c) => c.getManagedDomain(onMissing),
  (c) => c.getLocalUploads(onMissing),
  (c) => c.getSippy(onMissing),
  (c) => c.listCustomDomains(onMissing),
  (c) => c.listJobs(onMissing),
  (c) => c.listEventNotificationRules(onMissing),
  (c) => c.getCatalog(onMissing),
  (c) => c.getCatalogMaintenanceConfig(onMissing),
  (c) => c.getBucketTags({ account_id: accountId, resource_id: missing }),
];

const authenticationError = {
  kind: "permission",
  code: "10000",
  message: "Authentication error",
  callMayHaveApplied: false,
};

// Each test sends its own create, so that it can check by itself that the
// refused create made no bucket.
function callsWithCreate(label: string) {
  const name = bucketName(label);
  refusedNames.push(name);
  const create: Send = (c) => c.createBucket({ account_id: accountId, name });
  return { name, calls: [create, ...reads] };
}

async function expectNoBucket(name: string) {
  const error = await failure(
    r2.getBucket({ account_id: accountId, bucket_name: name }),
  );
  expectError(error, CloudflareNotFoundError, {
    kind: "not found",
    code: "10006",
    status: 404,
    message: "The specified bucket does not exist.",
  });
}

test("calls with an invalid token are refused with 401 and code 10000, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-bad");
  for (const send of calls) {
    const token = randomBytes(20).toString("hex");
    const error = await failure(send(new R2({ token })));
    // The entry has no status, because the 403 below has the same code.
    expect(error.status).toBe(401);
    expectError(error, CloudflarePermissionError, authenticationError);
  }
  await expectNoBucket(name);
});

test("calls with no Authorization header are refused with 400 and code 9106, and the create makes no bucket", async () => {
  const { name, calls } = callsWithCreate("auth-none-hdr");
  for (const send of calls) {
    // The transport sends no Authorization header for an empty token.
    const error = await failure(send(new R2({ token: "" })));
    expectError(error, CloudflarePermissionError, {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    });
  }
  await expectNoBucket(name);
});

test.each([{ label: "list" }, { label: "get" }])(
  "$label on an account the token cannot access is refused with 403 and code 10000",
  async ({ label }) => {
    const otherAccount = randomBytes(16).toString("hex");
    const error = await failure(
      label === "list"
        ? r2.listBuckets({ account_id: otherAccount })
        : r2.getBucket({ account_id: otherAccount, bucket_name: missing }),
    );
    expect(error.status).toBe(403);
    expectError(error, CloudflarePermissionError, authenticationError);
    // Unlike the 401 above, this error carries a documentation_url.
    expect(error.body).toMatchObject({
      errors: [
        {
          documentation_url:
            "https://developers.cloudflare.com/api/resources/r2",
        },
      ],
    });
  },
);
