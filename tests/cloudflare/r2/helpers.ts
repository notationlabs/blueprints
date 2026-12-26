import { randomBytes } from "node:crypto";
import {
  call,
  type CallRequest,
  type Envelope,
} from "../../../blueprints/cloudflare/transport.ts";
import { accountId, settle } from "../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../helpers.ts";
export { expectError } from "../../helpers.ts";

export type Jurisdiction = "eu" | "us" | "fedramp";

export const BUCKETS = "/accounts/{account_id}/r2/buckets";
export const BUCKET = `${BUCKETS}/{bucket_name}`;

// A bucket name that no other test uses.
export function bucketName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

/** The header that addresses a bucket in a jurisdiction. */
export function inJurisdiction(jurisdiction?: Jurisdiction) {
  return { "cf-r2-jurisdiction": jurisdiction };
}

// Calls a route of one bucket, such as `bucketCall("GET", name, "/cors")`.
export function bucketCall<Result = unknown>(
  method: string,
  bucket_name: string,
  suffix = "",
  request: CallRequest = {},
) {
  return call<Envelope & { result: Result }>(`${method} ${BUCKET}${suffix}`, {
    ...request,
    path: { account_id: accountId, bucket_name, ...request.path },
  });
}

const made: { name: string; jurisdiction?: Jurisdiction }[] = [];

// Records a bucket for `removeBuckets`. Call it before a create that might
// succeed unexpectedly.
export function track(name: string, jurisdiction?: Jurisdiction) {
  made.push({ name, jurisdiction });
  return name;
}

export async function makeBucket(
  label: string,
  jurisdiction?: Jurisdiction,
): Promise<string> {
  const name = track(bucketName(label), jurisdiction);
  await call(`POST ${BUCKETS}`, {
    path: { account_id: accountId },
    header: inJurisdiction(jurisdiction),
    body: { name },
  });
  return name;
}

// Deletes the tracked buckets. Locks block object deletion and notification
// rules block bucket deletion, so both go first. A test that uploads objects
// passes their keys to `deleteObjects` before this runs. Throws with the names
// of the buckets that remain.
export async function removeBuckets() {
  const left: string[] = [];
  for (const { name, jurisdiction } of made.splice(0)) {
    const request = { header: inJurisdiction(jurisdiction) };
    await settle(bucketCall("DELETE", name, "/lock", request));
    await removeNotifications(name, jurisdiction);
    const deleted = await settle(bucketCall("DELETE", name, "", request));
    // 10006 is NoSuchBucket.
    if (!deleted.ok && deleted.error.code !== "10006") {
      left.push(`${name}: ${deleted.error.message}`);
    }
  }
  if (left.length > 0) throw new Error(`buckets left: ${left.join("; ")}`);
}

async function removeNotifications(
  bucket_name: string,
  jurisdiction?: Jurisdiction,
) {
  const base =
    "/accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration";
  const path = { account_id: accountId, bucket_name };
  const header = inJurisdiction(jurisdiction);
  const rules = await settle(
    call<Envelope & { result: { queues?: { queueId: string }[] } }>(
      `GET ${base}`,
      { path, header },
    ),
  );
  if (!rules.ok) return;
  for (const { queueId } of rules.body.result.queues ?? []) {
    await settle(
      call(`DELETE ${base}/queues/{queue_id}`, {
        path: { ...path, queue_id: queueId },
        header,
      }),
    );
  }
}

export async function putObject(
  bucket_name: string,
  key: string,
  body = "x",
  header: Record<string, string | undefined> = {},
) {
  return bucketCall("PUT", bucket_name, "/objects/{object_key}", {
    path: { object_key: key },
    header: { "Content-Type": "text/plain", ...header },
    raw: body,
  });
}

export async function deleteObjects(
  bucket_name: string,
  keys: string[],
  jurisdiction?: Jurisdiction,
) {
  for (const object_key of keys) {
    await settle(
      bucketCall("DELETE", bucket_name, "/objects/{object_key}", {
        path: { object_key },
        header: inJurisdiction(jurisdiction),
      }),
    );
  }
}
