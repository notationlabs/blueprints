import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { expect, vi } from "vitest";
import { Workers } from "../../../blueprints/cloudflare/workers.ts";
import {
  call,
  CloudflareError,
} from "../../../blueprints/cloudflare/transport.ts";
import { accountId, failure } from "../helpers.ts";

export { accountId, failure, settle } from "../helpers.ts";
export { expectError } from "../../helpers.ts";

export const workers = new Workers();

const NAMESPACES = "/accounts/{account_id}/workers/durable_objects/namespaces";

export const COMPATIBILITY_DATE = "2025-08-06";

/** A name for a Worker that a test creates. Tests touch only `bp-` Workers. */
export function workerName(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

/** A binding of a Durable Object class that the Worker hosts. */
export const doBinding = (className: string) => ({
  type: "durable_object_namespace" as const,
  name: className,
  class_name: className,
});

/** A live, SQLite-backed Durable Object export. */
export const live = { type: "durable-object", storage: "sqlite" } as const;

/**
 * A module that exports a Durable Object class for each name. Each object
 * counts the requests that it has served, in its storage, and the Worker
 * sends `/<class>` to the object named `x` of the binding `<class>`, so that
 * a count that carries on shows that the objects kept their storage.
 */
export function code(...classes: string[]): string {
  const objects = classes.map(
    (name) =>
      `export class ${name} extends DurableObject {
  async fetch() {
    const count = ((await this.ctx.storage.get("count")) ?? 0) + 1;
    await this.ctx.storage.put("count", count);
    return new Response(String(count));
  }
}`,
  );
  return [
    `import { DurableObject } from "cloudflare:workers";`,
    ...objects,
    `export default {
  fetch(request, env) {
    const name = new URL(request.url).pathname.slice(1);
    if (!env[name]?.idFromName) return new Response(JSON.stringify(Object.keys(env)), { status: 404 });
    return env[name].get(env[name].idFromName("x")).fetch(request);
  },
};`,
  ].join("\n");
}

/** A module that answers every request with `ok`. */
export const okCode = `export default { fetch() { return new Response("ok") } }`;

/** The `main_module` and `modules` of a version with one module. */
export function modules(source: string) {
  return {
    main_module: "index.mjs",
    modules: [
      {
        name: "index.mjs",
        content_type: "application/javascript+module",
        content_base64: Buffer.from(source).toString("base64"),
      },
    ],
  };
}

export type Version = Awaited<ReturnType<typeof workers.createVersion>> & {
  exports_reconciliation?: {
    created: string[];
    deleted: string[];
    renamed: { from: string; to: string }[];
    transferred: { class: string; to: string; phase: string }[];
    transfer_pending: { class: string; from: string }[];
    info: { class: string; scenario: string }[];
  };
};

const created = new Set<string>();

/** Creates a Worker. `removeWorkers` deletes it. */
export async function createWorker(
  name: string,
  body: Omit<
    Parameters<typeof workers.createWorker>[0],
    "account_id" | "name"
  > = {},
) {
  if (!name.startsWith("bp-")) throw new Error(`not a test Worker: ${name}`);
  created.add(name);
  return workers.createWorker({ account_id: accountId, name, ...body });
}

/**
 * Deletes the Workers that `createWorker` made, with `force`, so that a
 * Worker that another of them binds is deleted too. A Worker that is already
 * gone is ignored.
 */
export async function removeWorkers(): Promise<void> {
  for (const name of created) {
    if (!name.startsWith("bp-")) continue;
    await workers
      .deleteWorker({ account_id: accountId, worker_id: name, force: true })
      .catch((error) => {
        if (!(error instanceof CloudflareError && error.status === 404)) {
          throw error;
        }
      });
  }
  created.clear();
}

/**
 * Creates a version of the Worker, and deploys it to all of the traffic when
 * `deploy` is true. `worker` is the Worker's id or name. The body is sent as
 * it is given, so that a test can send what the client's types refuse.
 */
export async function createVersion(
  worker: string,
  body: Record<string, unknown>,
  { deploy = true }: { deploy?: boolean } = {},
): Promise<Version> {
  return (await workers.createVersion({
    account_id: accountId,
    worker_id: worker,
    ...(deploy ? { deploy: true } : {}),
    compatibility_date: COMPATIBILITY_DATE,
    ...body,
  } as never)) as Version;
}

/** Reads a version, with its modules when `withModules` is true. */
export async function getVersion(
  worker: string,
  versionId: string,
  { withModules = false } = {},
) {
  return workers.getVersion({
    account_id: accountId,
    worker_id: worker,
    version_id: versionId,
    ...(withModules ? { include: "modules" as const } : {}),
  });
}

/** The newest version of the Worker, the first that the list returns. */
export async function latestVersion(worker: string) {
  const { result } = await workers.listVersions({
    account_id: accountId,
    worker_id: worker,
  });
  return getVersion(worker, result[0]!.id!);
}

/** Deploys a version to all of the Worker's traffic. */
export async function deploy(scriptName: string, versionId: string) {
  return workers.createDeployment({
    account_id: accountId,
    script_name: scriptName,
    strategy: "percentage",
    versions: [{ percentage: 100, version_id: versionId }],
  } as never);
}

export interface Namespace {
  id: string;
  name: string;
  script: string;
  class: string;
  use_sqlite?: boolean;
  use_containers?: boolean;
}

/**
 * The Durable Object namespaces that the Workers host, by
 * `<worker>:<class>`. No blueprint has the namespace list, so it is called
 * with `call`.
 */
export async function namespaces(
  ...scripts: string[]
): Promise<Record<string, Namespace>> {
  const found: Namespace[] = [];
  for (let page = 1; ; page++) {
    const { result } = await call<{ result: Namespace[] }>(
      `GET ${NAMESPACES}`,
      {
        path: { account_id: accountId },
        query: { page, per_page: 1000 },
      },
    );
    found.push(...result.filter((n) => scripts.includes(n.script)));
    if (result.length === 0) break;
  }
  return Object.fromEntries(found.map((n) => [`${n.script}:${n.class}`, n]));
}

/**
 * The namespaces of `namespaces`, read again until `check` passes. The
 * namespace list can show a change a few seconds after the version that made
 * it.
 */
export function settledNamespaces(
  scripts: string[],
  check: (found: Record<string, Namespace>) => void,
): Promise<Record<string, Namespace>> {
  return vi.waitFor(
    async () => {
      const found = await namespaces(...scripts);
      check(found);
      return found;
    },
    { timeout: 30_000, interval: 1_000 },
  );
}

/**
 * Asks the Worker's object of `className` for its count, through workers.dev,
 * until the Worker answers with a count. A deploy takes a few seconds to reach
 * the edge, so an answer before then may come from the previous version.
 * `after` is the count that the answer must be past.
 */
export async function count(
  url: string,
  className: string,
  after = 0,
): Promise<number> {
  let last = "";
  for (let tries = 0; tries < 30; tries++) {
    const response = await fetch(`${url}/${className}`);
    last = `${response.status} ${await response.text()}`;
    const value = Number(last.slice(4));
    if (response.ok && value > after) return value;
    await sleep(2000);
  }
  throw new Error(`${url}/${className} did not answer with a count: ${last}`);
}

/**
 * Asserts that the call failed with a 400 whose reconciliation details have
 * the scenario for the class.
 */
export async function expectReconciliationFailure(
  promise: Promise<unknown>,
  className: string,
  scenario: string,
) {
  const error = await failure(promise);
  expect(error.status).toBe(400);
  expect(error.code).toBe("100402");
  const details = (
    error.body as {
      errors: { meta?: { details?: { class: string; scenario: string }[] } }[];
    }
  ).errors[0]!.meta?.details;
  expect(details).toContainEqual(
    expect.objectContaining({ class: className, scenario }),
  );
  return error;
}
