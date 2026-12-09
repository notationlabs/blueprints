import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  Tokens,
  type CreateAccountTokenInput,
} from "../../../../blueprints/cloudflare/tokens.ts";
import { accountId } from "../../helpers.ts";

export { accountId, errorsOf, failure, ok, settle } from "../../helpers.ts";

export const tokens = new Tokens();

// Every token that the tests create has a name with this prefix, so that a
// run that fails before its cleanup leaves tokens that can be found.
export const tokenPrefix = "bp-at-";

export const tokenName = (label: string) =>
  `${tokenPrefix}${label}-${randomBytes(4).toString("hex")}`;

// The permission group `Workers KV Storage Read`, which is scoped to accounts
// and grants little.
export const kvReadGroup = "8b47d2786a534c08a1f94ee8f9f599ef";

// The resource key of the test account.
export const accountResource = `com.cloudflare.api.account.${accountId}`;

// A policy that allows `Workers KV Storage Read` on the test account.
export const kvReadPolicy = () => ({
  effect: "allow" as const,
  permission_groups: [{ id: kvReadGroup }],
  resources: { [accountResource]: "*" },
});

const created: string[] = [];

/**
 * Creates a token with the KV read policy, and any other members of
 * `input`, and registers it for `deleteTokens`. Returns the create's result.
 */
export async function makeToken(
  label: string,
  input: Partial<Omit<CreateAccountTokenInput, "account_id">> = {},
) {
  const token = await tokens.createAccountToken({
    account_id: accountId,
    name: tokenName(label),
    policies: [kvReadPolicy()],
    ...input,
  });
  created.push(token.id);
  return token;
}

/** Registers a token that a test created by other means for `deleteTokens`. */
export const track = (id: string) => created.push(id);

/** Deletes every token that `makeToken` created or `track` registered. */
export async function deleteTokens() {
  for (const id of created.splice(0)) {
    await tokens
      .deleteAccountToken({ account_id: accountId, token_id: id })
      .catch(() => {});
  }
}

/**
 * The status of a call that lists the account's KV namespaces with `value` as
 * its bearer token: 200 when Cloudflare accepts the token.
 */
export async function kvListStatus(value: string): Promise<number> {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${value}` } },
  );
  return response.status;
}

/**
 * Calls `check` every 2 s until it returns true, for up to `ms` milliseconds.
 * Returns the milliseconds it took, or throws.
 */
export async function pollUntil(
  check: () => Promise<boolean>,
  ms = 120_000,
): Promise<number> {
  const start = Date.now();
  while (!(await check())) {
    if (Date.now() - start > ms) {
      throw new Error(`the condition did not hold within ${ms} ms`);
    }
    await sleep(2000);
  }
  return Date.now() - start;
}
