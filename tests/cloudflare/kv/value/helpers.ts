import { randomBytes } from "node:crypto";
import { KV } from "../../../../blueprints/cloudflare/kv.ts";
import { accountId, settle } from "../../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../../helpers.ts";
export { expectError } from "../../../helpers.ts";

// The KV client with the token of the environment, CLOUDFLARE_API_TOKEN.
export const kv = new KV();

// The namespaces that a file made, which `removeNamespaces` deletes. A test
// changes only the keys of a namespace that its file made.
const made: string[] = [];

// Creates a namespace with a fresh title, which starts with `bp-`, and
// records it for deletion. A new namespace can answer the key calls with
// 404 10013 for about 20 seconds, so unless `ready` is false this waits
// until the key list answers.
export async function makeNamespace(label: string, ready = true) {
  const namespace = await kv.createNamespace({
    account_id: accountId,
    title: `bp-${label}-${randomBytes(4).toString("hex")}`,
  });
  made.push(namespace.id);
  if (ready) {
    const at = { account_id: accountId, namespace_id: namespace.id };
    await until(
      () => settle(kv.listKeys(at)),
      (listed) => listed.ok,
    );
  }
  return namespace.id;
}

// Deletes the namespaces that a file made.
export async function removeNamespaces() {
  for (const namespace_id of made.splice(0)) {
    await kv
      .deleteNamespace({ account_id: accountId, namespace_id })
      .catch(() => {});
  }
}

// A key name that no other test of the file uses.
export const keyName = (label: string) =>
  `${label}-${randomBytes(4).toString("hex")}`;

export const bytes = (text: string) => new TextEncoder().encode(text);

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Repeats `read` every 2 seconds until `done` holds for its result, for up
 * to `limit` ms, and returns the last result with the time that it took.
 * Logs each result that doesn't end the wait.
 */
export async function until<T>(
  read: () => Promise<T>,
  done: (result: T) => boolean,
  limit = 120_000,
) {
  const start = Date.now();
  for (;;) {
    const result = await read();
    const ms = Date.now() - start;
    if (done(result) || ms > limit) return { result, ms };
    console.log(`${ms} ms: ${JSON.stringify(result)}`);
    await sleep(2000);
  }
}

// The keys of a namespace as the key list shows them, from every page.
export async function listedKeys(namespace_id: string, prefix?: string) {
  const keys = [];
  let cursor: string | undefined;
  do {
    const page = await kv.listKeys({
      account_id: accountId,
      namespace_id,
      prefix,
      cursor,
    });
    keys.push(...page.result);
    cursor = page.result_info.cursor || undefined;
  } while (cursor);
  return keys;
}

// The entry of the key list for one key, or undefined when the list
// doesn't have it.
export async function listedKey(namespace_id: string, key_name: string) {
  const keys = await listedKeys(namespace_id, key_name);
  return keys.find((key) => key.name === key_name);
}
