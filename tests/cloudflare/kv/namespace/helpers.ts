import { randomBytes } from "node:crypto";
import { KV } from "../../../../blueprints/cloudflare/kv.ts";
import { accountId } from "../../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../../helpers.ts";
export { expectError } from "../../../helpers.ts";

// The KV client with the token of the environment, CLOUDFLARE_API_TOKEN.
export const kv = new KV();

// A title that no other test uses. Every title that a test makes starts with
// `bp-`.
export function title(label: string): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}`;
}

// The namespaces that a file made, which `removeNamespaces` deletes.
export const made: string[] = [];

// Creates a namespace with a fresh title and records it for deletion.
export async function makeNamespace(
  label: string,
  extra: { jurisdiction?: "eu" | "fedramp" | "us" } = {},
) {
  const namespace = await kv.createNamespace({
    account_id: accountId,
    title: title(label),
    ...extra,
  });
  made.push(namespace.id);
  return namespace;
}

// Deletes the namespaces that a file made. One that is already gone is
// ignored.
export async function removeNamespaces() {
  for (const namespace_id of made.splice(0)) {
    await kv
      .deleteNamespace({ account_id: accountId, namespace_id })
      .catch(() => {});
  }
}

// Creates a namespace from `input`, sent as it is, and records it for
// deletion.
export async function createNamespace(input: Record<string, unknown>) {
  const namespace = await kv.createNamespace({
    account_id: accountId,
    ...input,
  } as never);
  made.push(namespace.id);
  return namespace;
}

// The namespaces of the account whose title is `title`, read from every page
// of the list.
export async function listedWithTitle(title: string) {
  const found = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await kv.listNamespaces({
      account_id: accountId,
      per_page: 1000,
      page,
    });
    found.push(...result.filter((namespace) => namespace.title === title));
    if (page >= result_info.total_pages) return found;
  }
}

// The namespace with this id as the list shows it, or undefined when no page
// of the list has it.
export async function listed(namespace_id: string) {
  for (let page = 1; ; page++) {
    const { result, result_info } = await kv.listNamespaces({
      account_id: accountId,
      page,
      per_page: 100,
    });
    const found = result.find((namespace) => namespace.id === namespace_id);
    if (found) return found;
    if (page >= result_info.total_pages) return undefined;
  }
}
