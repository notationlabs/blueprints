import { randomBytes } from "node:crypto";
import Cloudflare from "cloudflare";
import {
  call,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId } from "../../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../../helpers.ts";
export { expectError } from "../../../helpers.ts";

// The R2 client with the token of the environment, CLOUDFLARE_API_TOKEN.
export const r2 = new R2();

// The Cloudflare SDK, for the object calls that no blueprint has.
export const client = new Cloudflare({
  apiToken: process.env.CLOUDFLARE_API_TOKEN!,
});

export function bucketName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

const OBJECTS = "/accounts/{account_id}/r2/buckets/{bucket_name}/objects";

export async function putObject(
  bucket: string,
  key: string,
  data: string,
  jurisdiction?: BucketJurisdiction,
) {
  return call<{ result: { storage_class: string } }>(`PUT ${OBJECTS}/{key}`, {
    path: { account_id: accountId, bucket_name: bucket, key },
    header: {
      "Content-Type": "text/plain",
      "cf-r2-jurisdiction": jurisdiction,
    },
    raw: data,
  });
}

// Deletes a bucket that a test made. It removes lock rules and objects first,
// so that the delete isn't refused. A bucket that is already gone is ignored.
export async function removeBucket(
  name: string,
  jurisdiction: BucketJurisdiction = "default",
): Promise<void> {
  const input = {
    account_id: accountId,
    bucket_name: name,
    "cf-r2-jurisdiction": jurisdiction,
  };
  const request = {
    path: { account_id: accountId, bucket_name: name },
    header: { "cf-r2-jurisdiction": jurisdiction },
  };
  await r2.putBucketLock({ ...input, rules: [] }).catch(() => {});
  for (let deleted = true; deleted;) {
    const list = await call(`GET ${OBJECTS}`, request).catch(() => undefined);
    const objects = Array.isArray(list?.result)
      ? (list.result as { key: string }[])
      : [];
    deleted = false;
    for (const { key } of objects) {
      await call(`DELETE ${OBJECTS}/{key}`, {
        ...request,
        path: { ...request.path, key },
      }).then(
        () => (deleted = true),
        () => {},
      );
    }
  }
  try {
    await r2.deleteBucket(input);
  } catch (error) {
    if (!(error instanceof CloudflareNotFoundError)) throw error;
  }
}
