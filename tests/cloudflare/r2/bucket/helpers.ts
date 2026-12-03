import { randomBytes } from "node:crypto";
import Cloudflare from "cloudflare";
import { match } from "../../../../blueprints/errors.ts";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  deleteBucket,
  errors,
  putBucketLock,
  type Jurisdiction,
} from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { accountId } from "../../helpers.ts";

export { accountId, failure, ok, settle, type Failure } from "../../helpers.ts";
export type { Jurisdiction };

// The Cloudflare SDK, for the object calls that no blueprint has.
export const client = new Cloudflare({
  apiToken: process.env.CLOUDFLARE_API_TOKEN!,
});

export function bucketName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

const OBJECTS = "/accounts/{account_id}/r2/buckets/{bucket_name}/objects";

// Uploads an object. The transport sends a JSON body, so this uses fetch.
export async function putObject(
  bucket: string,
  key: string,
  data: string,
  jurisdiction?: Jurisdiction,
) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${encodeURIComponent(key)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "text/plain",
        ...(jurisdiction && { "cf-r2-jurisdiction": jurisdiction }),
      },
      body: data,
    },
  );
  return {
    status: response.status,
    body: (await response.json()) as { result: { storage_class: string } },
  };
}

// Deletes a bucket that a test made. It removes lock rules and objects first,
// so that the delete isn't refused. A bucket that is already gone is ignored.
export async function removeBucket(
  name: string,
  jurisdiction: Jurisdiction = "default",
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
  await putBucketLock({ ...input, rules: [] }).catch(() => {});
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
    await deleteBucket(input);
  } catch (error) {
    if (match(errors.deleteBucket, error)?.kind !== "not found") throw error;
  }
}
