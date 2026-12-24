import {
  call,
  type CallRequest,
  type Envelope,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketCall,
  bucketName,
  BUCKETS,
  inJurisdiction,
  settle,
  track,
  type Jurisdiction,
} from "../helpers.ts";

export type Answer<Result = any> = Envelope & {
  result: Result;
  result_info?: any;
};

export const wait = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export const account = { account_id: accountId };

export function api<Result = any>(name: string, request: CallRequest = {}) {
  return call<Answer<Result>>(name, {
    ...request,
    path: { ...account, ...request.path },
  });
}

export function post(body: unknown, jurisdiction?: string) {
  return api(`POST ${BUCKETS}`, {
    header: inJurisdiction(jurisdiction as Jurisdiction),
    body,
  });
}

export function list(query: CallRequest["query"], jurisdiction?: Jurisdiction) {
  return api<{ buckets: { name: string }[] }>(`GET ${BUCKETS}`, {
    query,
    header: inJurisdiction(jurisdiction),
  });
}

/** Creates a bucket that `removeBuckets` deletes, and returns its name. */
export async function make(
  label: string,
  body: Record<string, unknown> = {},
  jurisdiction?: Jurisdiction,
) {
  const name = track(bucketName(label), jurisdiction);
  await post({ name, ...body }, jurisdiction);
  return name;
}

export async function read(name: string, jurisdiction?: Jurisdiction) {
  const answer = await bucketCall("GET", name, "", {
    header: inJurisdiction(jurisdiction),
  });
  return answer.result as Record<string, string>;
}

export function setClass(
  name: string,
  storageClass: string | undefined,
  request: CallRequest = {},
) {
  return bucketCall("PATCH", name, "", {
    ...request,
    header: { "cf-r2-storage-class": storageClass, ...request.header },
  });
}

/** Runs every cleanup step, then throws with what the failed ones reported. */
export async function cleanUp(...steps: (() => Promise<unknown>)[]) {
  const failures: string[] = [];
  for (const step of steps) {
    try {
      await step();
    } catch (error) {
      failures.push((error as Error).message);
    }
  }
  if (failures.length > 0) throw new Error(failures.join("; "));
}

/** Awaits a cleanup call that may fail with one of these codes. */
export async function allow(promise: Promise<unknown>, ...codes: string[]) {
  const answer = await settle(promise);
  if (answer.ok) return;
  const { status, code, message } = answer.error;
  if (!codes.includes(code!)) throw new Error(`${status} ${code} ${message}`);
}

/** Awaits a call that must fail, and returns its status, code and message. */
export async function refusal(promise: Promise<unknown>) {
  const answer = await settle(promise);
  if (answer.ok) throw new Error("expected the call to fail, but it succeeded");
  const { status, code, message } = answer.error;
  return { status, code, message };
}

export function catalog(method: string, bucket_name: string, suffix = "") {
  return api(
    `${method} /accounts/{account_id}/basin-catalog/{bucket_name}${suffix}`,
    {
      path: { bucket_name },
    },
  );
}

export async function catalogOf(bucket_name: string) {
  const { result } = await api<{
    warehouses: { bucket: string; id: string }[];
  }>("GET /accounts/{account_id}/basin-catalog");
  return result.warehouses.find((entry) => entry.bucket === bucket_name);
}

const NOTIFICATIONS =
  "/accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration";

export function notifications(
  method: string,
  bucket_name: string,
  queue_id?: string,
  request: CallRequest = {},
) {
  const suffix = queue_id === undefined ? "" : "/queues/{queue_id}";
  return api(`${method} ${NOTIFICATIONS}${suffix}`, {
    ...request,
    path: { bucket_name, queue_id },
  });
}

const queues: string[] = [];

export async function makeQueue() {
  const { result } = await api("POST /accounts/{account_id}/queues", {
    body: { queue_name: bucketName("q") },
  });
  queues.push(result.queue_id);
  return result.queue_id as string;
}

/** Run after `removeBuckets`, which removes the notification rules. */
export async function removeQueues() {
  await cleanUp(
    ...queues.splice(0).map((queue_id) => () => {
      return api("DELETE /accounts/{account_id}/queues/{queue_id}", {
        path: { queue_id },
      });
    }),
  );
}
