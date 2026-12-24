import type { BucketJurisdiction } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { accountId, bucketName, r2, removeBucket } from "../bucket/helpers.ts";

export {
  accountId,
  bucketName,
  expectError,
  failure,
  r2,
} from "../bucket/helpers.ts";

const queues = new Set<string>();
const buckets = new Map<string, BucketJurisdiction>();

export const missingQueueId = "0".repeat(32);

export const hyphenated = (queueId: string) =>
  queueId.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

// The queues aren't covered by a blueprint, so these calls use the transport.
export async function makeQueue(label: string): Promise<string> {
  const { result } = await call<{ result: { queue_id: string } }>(
    "POST /accounts/{account_id}/queues",
    {
      path: { account_id: accountId },
      body: { queue_name: bucketName(label) },
    },
  );
  queues.add(result.queue_id);
  return result.queue_id;
}

export async function deleteQueue(queueId: string): Promise<void> {
  await call("DELETE /accounts/{account_id}/queues/{queue_id}", {
    path: { account_id: accountId, queue_id: queueId },
  });
  queues.delete(queueId);
}

export async function makeBucket(
  label: string,
  jurisdiction: BucketJurisdiction = "default",
): Promise<string> {
  const name = bucketName(label);
  buckets.set(name, jurisdiction);
  await r2.createBucket({
    account_id: accountId,
    name,
    "cf-r2-jurisdiction": jurisdiction,
  });
  return name;
}

export const on = (
  bucket_name: string,
  queue_id: string,
  jurisdiction?: BucketJurisdiction,
) => ({
  account_id: accountId,
  bucket_name,
  queue_id,
  "cf-r2-jurisdiction": jurisdiction,
});

// Removes the rules, buckets and queues that the file made. It tries every
// deletion before it reports the ones that failed.
export async function cleanUp(): Promise<void> {
  const failed: string[] = [];
  for (const [bucket, jurisdiction] of buckets) {
    for (const queue of queues) {
      await r2
        .deleteEventNotificationRules(on(bucket, queue, jurisdiction))
        .catch(() => {});
    }
    await removeBucket(bucket, jurisdiction).catch(() => failed.push(bucket));
  }
  for (const queue of queues) {
    await deleteQueue(queue).catch(() => failed.push(queue));
  }
  if (failed.length) throw new Error(`left behind: ${failed.join(", ")}`);
}
