import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { onTestFinished } from "vitest";
import { Artifacts } from "../../../blueprints/cloudflare/artifacts.ts";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../blueprints/cloudflare/transport.ts";
import { expectError, expectLeftOut } from "../../helpers.ts";
import { accountId, failure, settle } from "../helpers.ts";

export { accountId, expectError, expectLeftOut, failure, settle, sleep };
export const account = { account_id: accountId };
export const artifacts = new Artifacts();

export const uniqueName = (label = "ns") =>
  `bp-art-${label}-${randomBytes(5).toString("hex")}`;

/**
 * Calls `read` every 2 seconds until `done` accepts its result, and returns
 * that result. Fails after `timeout` milliseconds.
 */
export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  timeout = 90_000,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() > end) {
      throw new Error(`timed out, last result: ${JSON.stringify(value)}`);
    }
    await sleep(2000);
  }
}

async function removeNamespace(at: { account_id: string; namespace: string }) {
  // The repository list leaves out a repository while it is imported or
  // forked, so list again until the namespace can be deleted.
  await until(
    async () => {
      const { result } = await artifacts.listRepositories({
        ...at,
        limit: 200,
      });
      for (const { name } of result) {
        await settle(artifacts.deleteRepository({ ...at, name }));
      }
      return settle(artifacts.deleteNamespace(at));
    },
    (deleted) => deleted.ok || deleted.error instanceof CloudflareNotFoundError,
  );
}

/**
 * Reserves a namespace name for a test without creating the namespace. The
 * namespace and its repositories are deleted when the test ends.
 */
export function reserveNamespace(namespace = uniqueName()) {
  const at = { ...account, namespace };
  onTestFinished(() => removeNamespace(at));
  return at;
}

/** Creates a repository in a new namespace that is deleted with the test. */
export async function newRepository(
  options: {
    description?: string;
    default_branch?: string;
    read_only?: boolean;
  } = {},
) {
  const at = { ...reserveNamespace(), name: "repo" };
  const created = await artifacts.createRepository({ ...at, ...options });
  return { at, created };
}

export async function missing(request: Promise<unknown>, message: string) {
  expectError(await failure(request), CloudflareNotFoundError, {
    code: "10200",
    status: 404,
    message,
  });
}

export async function invalid(
  request: Promise<unknown>,
  message: string,
  code = "10100",
  status = 400,
) {
  expectError(await failure(request), CloudflareInvalidInputError, {
    code,
    status,
    message,
  });
}
