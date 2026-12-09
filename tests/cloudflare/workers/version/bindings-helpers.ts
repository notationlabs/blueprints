import { setTimeout as sleep } from "node:timers/promises";
import {
  call,
  CloudflareError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { R2 } from "../../../../blueprints/cloudflare/r2.ts";
import {
  accountId,
  createVersion,
  getVersion,
  modules,
  okCode,
} from "../helpers.ts";

export const r2 = new R2();

const KV = "/accounts/{account_id}/storage/kv/namespaces";

/** The ids of the KV namespaces that `createNamespace` made. */
const namespacesMade = new Set<string>();

/**
 * Creates a KV namespace. No blueprint has KV namespaces, so it is created
 * with `call`. `removeStorage` deletes it.
 */
export async function createNamespace(title: string): Promise<string> {
  if (!title.startsWith("bp-"))
    throw new Error(`not a test namespace: ${title}`);
  const { result } = await call<{ result: { id: string } }>(`POST ${KV}`, {
    path: { account_id: accountId },
    body: { title },
  });
  namespacesMade.add(result.id);
  return result.id;
}

const bucketsMade = new Set<string>();

/** Creates an R2 bucket. `removeStorage` deletes it. */
export async function createBucket(name: string): Promise<void> {
  if (!name.startsWith("bp-")) throw new Error(`not a test bucket: ${name}`);
  bucketsMade.add(name);
  await r2.createBucket({ account_id: accountId, name } as never);
}

/**
 * Deletes the KV namespaces and R2 buckets that the tests made, with the
 * objects in the buckets.
 */
export async function removeStorage(): Promise<void> {
  for (const id of namespacesMade) {
    await call(`DELETE ${KV}/{namespace_id}`, {
      path: { account_id: accountId, namespace_id: id },
    });
  }
  namespacesMade.clear();
  const objects = "/accounts/{account_id}/r2/buckets/{bucket_name}/objects";
  for (const bucket of bucketsMade) {
    const path = { account_id: accountId, bucket_name: bucket };
    const list = await call<{ result: { key: string }[] }>(`GET ${objects}`, {
      path,
    });
    for (const { key } of list.result) {
      await call(`DELETE ${objects}/{key}`, { path: { ...path, key } });
    }
    await r2.deleteBucket({ account_id: accountId, bucket_name: bucket });
  }
  bucketsMade.clear();
}

/**
 * Reads a version. A version that was just created can answer 404 for a few
 * seconds, so a 404 is retried.
 */
export async function readVersion(worker: string, versionId: string) {
  for (let tries = 0; ; tries++) {
    try {
      return await getVersion(worker, versionId);
    } catch (error) {
      if (!(error instanceof CloudflareError && error.status === 404)) {
        throw error;
      }
      if (tries === 20) throw error;
      await sleep(1000);
    }
  }
}

/** Creates a version of `okCode` with the bindings, without deploying it. */
export function withBindings(worker: string, bindings: unknown[]) {
  return createVersion(
    worker,
    { ...modules(okCode), bindings },
    {
      deploy: false,
    },
  );
}

/**
 * Fetches the URL until it answers 200 with JSON that `done` accepts. A
 * deploy takes a few seconds to reach the edge.
 */
export async function fetchJson<T>(
  url: string,
  done: (body: T) => boolean,
): Promise<T> {
  let last = "";
  for (let tries = 0; tries < 30; tries++) {
    const response = await fetch(url);
    last = `${response.status} ${await response.text()}`;
    if (response.ok) {
      const body = JSON.parse(last.slice(4)) as T;
      if (done(body)) return body;
    }
    await sleep(2000);
  }
  throw new Error(`${url} did not answer as expected: ${last}`);
}
