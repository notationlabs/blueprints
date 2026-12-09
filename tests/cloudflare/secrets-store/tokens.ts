import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { expect } from "vitest";
import { accountId, client, settle } from "./helpers.ts";

const tokensApi = `https://api.cloudflare.com/client/v4/accounts/${accountId}/tokens`;

async function tokensCall(method: string, path: string, body?: unknown) {
  const response = await fetch(`${tokensApi}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return (await response.json()) as {
    success: boolean;
    errors: unknown[];
    result: any;
  };
}

// A new token is refused for some seconds after it is created. This calls
// `works` every 2 s until it returns true, for up to 2 minutes.
async function waitUntilValid(works: () => Promise<boolean>): Promise<void> {
  const start = Date.now();
  while (!(await works())) {
    if (Date.now() - start > 120_000) {
      throw new Error("the new token did not become valid in 2 minutes");
    }
    await sleep(2000);
  }
}

async function kvNamespacesListed(token: string): Promise<boolean> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return response.status === 200;
}

export type Tokens = {
  // Holds only Secrets Store Read.
  read: string;
  // Holds only Secrets Store Write.
  write: string;
  // Holds only Workers KV Storage Read, which has nothing to do with Secrets
  // Store. A token needs at least one permission, and this one lets the
  // tests tell when the token is valid.
  none: string;
  // Deletes the tokens, and checks that none with the prefix is left.
  remove: () => Promise<void>;
};

// Creates three account tokens, on this account only, that expire in one
// hour, and waits until each is valid. Every token's name starts with
// `prefix`.
export async function createTokens(prefix: string): Promise<Tokens> {
  const groups = await tokensCall("GET", "/permission_groups");
  if (!groups.success) throw new Error(JSON.stringify(groups.errors));
  const groupIds = new Map<string, string>(
    groups.result.map((g: { id: string; name: string }) => [g.name, g.id]),
  );
  const created: string[] = [];

  const create = async (label: string, group: string) => {
    const id = groupIds.get(group);
    if (!id) throw new Error(`no permission group named ${group}`);
    const expires = new Date(Date.now() + 3600_000)
      .toISOString()
      .replace(/\.\d+Z$/, "Z");
    const res = await tokensCall("POST", "", {
      name: `${prefix}${label}-${randomBytes(4).toString("hex")}`,
      expires_on: expires,
      policies: [
        {
          effect: "allow",
          resources: { [`com.cloudflare.api.account.${accountId}`]: "*" },
          permission_groups: [{ id }],
        },
      ],
    });
    if (!res.success) {
      throw new Error(`token create failed: ${JSON.stringify(res.errors)}`);
    }
    created.push(res.result.id);
    return res.result.value as string;
  };

  const remove = async () => {
    for (const id of created) await tokensCall("DELETE", `/${id}`);
    const list = await tokensCall("GET", "?per_page=50");
    if (!list.success) throw new Error(JSON.stringify(list.errors));
    expect(
      list.result.filter((t: { name: string }) => t.name.startsWith(prefix)),
    ).toEqual([]);
  };

  try {
    const read = await create("read", "Secrets Store Read");
    const write = await create("write", "Secrets Store Write");
    const none = await create("kv-read", "Workers KV Storage Read");

    const listed = (token: string) => async () =>
      (await settle(client({ token }).listStores({ account_id: accountId })))
        .ok;
    await waitUntilValid(listed(read));
    await waitUntilValid(listed(write));
    await waitUntilValid(() => kvNamespacesListed(none));
    return { read, write, none, remove };
  } catch (error) {
    await remove().catch(() => {});
    throw error;
  }
}
