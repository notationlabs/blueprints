import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketName,
  inJurisdiction,
  makeBucket,
  removeBuckets,
  settle,
  type Jurisdiction,
} from "../helpers.ts";

const CONFIGURATION =
  "/accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration";
const QUEUES = "/accounts/{account_id}/queues";

export interface Rule {
  ruleId: string;
  createdAt: string;
  actions: string[];
  prefix: string;
  suffix: string;
  description?: string;
}

export interface QueueRules {
  queueId: string;
  queueName: string;
  rules: Rule[];
}

interface Request {
  body?: unknown;
  jurisdiction?: Jurisdiction;
}

function send<Result>(
  method: string,
  bucket_name: string,
  queue_id: string | undefined,
  { body, jurisdiction }: Request = {},
) {
  const route =
    queue_id === undefined
      ? CONFIGURATION
      : `${CONFIGURATION}/queues/{queue_id}`;
  return call<{ result: Result }>(`${method} ${route}`, {
    path: { account_id: accountId, bucket_name, queue_id },
    header: inJurisdiction(jurisdiction),
    body,
  });
}

export const add = (
  bucket: string,
  queue: string,
  rules: unknown,
  jurisdiction?: Jurisdiction,
) => send("PUT", bucket, queue, { body: { rules }, jurisdiction });

export const remove = (bucket: string, queue: string, request?: Request) =>
  send("DELETE", bucket, queue, request);

export const readQueue = async (
  bucket: string,
  queue: string,
  jurisdiction?: Jurisdiction,
) => (await send<QueueRules>("GET", bucket, queue, { jurisdiction })).result;

export const readAll = async (bucket: string, jurisdiction?: Jurisdiction) =>
  (
    await send<{ bucketName: string; queues: QueueRules[] }>(
      "GET",
      bucket,
      undefined,
      { jurisdiction },
    )
  ).result;

/** The rules that the bucket sends to the queue, which must have some. */
export const rulesOf = async (bucket: string, queue: string) =>
  (await readQueue(bucket, queue)).rules;

/** A queue's ID as the notification reads return it. */
export const dashed = (id: string) =>
  id.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");

export interface Queue {
  queue_id: string;
  queue_name: string;
  producers: { type: string; bucket_name?: string }[];
}

const buckets: { name: string; jurisdiction?: Jurisdiction }[] = [];
const queues: string[] = [];

export async function makeNotifyBucket(jurisdiction?: Jurisdiction) {
  const name = await makeBucket("notify", jurisdiction);
  buckets.push({ name, jurisdiction });
  return name;
}

export async function makeQueue() {
  const answer = await call<{ result: Queue }>(`POST ${QUEUES}`, {
    path: { account_id: accountId },
    body: { queue_name: bucketName("notify-queue") },
  });
  queues.push(answer.result.queue_id);
  return answer.result.queue_id;
}

export const queueCall = <Result = Queue>(
  method: string,
  queue_id: string,
  suffix = "",
  body?: unknown,
) =>
  call<{ result: Result }>(`${method} ${QUEUES}/{queue_id}${suffix}`, {
    path: { account_id: accountId, queue_id },
    body,
  });

// A queue with rules can't be deleted, so the rules go first. Throws with the
// IDs of the queues that remain.
export async function cleanUp() {
  for (const { name, jurisdiction } of buckets.splice(0)) {
    for (const queue of queues) {
      await settle(remove(name, queue, { jurisdiction }));
    }
  }
  const left: string[] = [];
  for (const queue of queues.splice(0)) {
    const deleted = await settle(queueCall("DELETE", queue));
    // 11000 is a queue that doesn't exist.
    if (!deleted.ok && deleted.error.code !== "11000") {
      left.push(`${queue}: ${deleted.error.message}`);
    }
  }
  await removeBuckets();
  if (left.length > 0) throw new Error(`queues left: ${left.join("; ")}`);
}
