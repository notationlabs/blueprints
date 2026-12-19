import { randomBytes } from "node:crypto";
import { expect } from "vitest";
import {
  Tokens,
  type CreateUserTokenInput,
} from "../../../../blueprints/cloudflare/tokens.ts";
import {
  call,
  CloudflareError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { failure } from "../../helpers.ts";
import { kvReadPolicy } from "../account-token/helpers.ts";

export { accountId, failure, settle } from "../../helpers.ts";
export {
  accountResource,
  kvListStatus,
  kvReadGroup,
  kvReadPolicy,
  pollUntil,
} from "../account-token/helpers.ts";

const token = process.env.CLOUDFLARE_USER_TOKENS_API_TOKEN;
if (!token) {
  throw new Error(
    "The tests of user tokens need CLOUDFLARE_USER_TOKENS_API_TOKEN, a user token with the permission User > API Tokens > Edit",
  );
}
export const tokens = new Tokens({ token });

/** A call with members that the client doesn't take. */
export const raw = async (
  operation: string,
  body?: unknown,
  token_id?: string,
) =>
  (
    await call(
      operation,
      {
        path: token_id === undefined ? {} : { token_id },
        ...(body === undefined ? {} : { body }),
      },
      { token },
    )
  )?.result as any;

export const create = "POST /user/tokens";
export const update = "PUT /user/tokens/{token_id}";

// Every token that the tests create has a name with this prefix, so that a
// run that fails before its cleanup leaves tokens that can be found.
export const prefix = `bp-ut-${randomBytes(4).toString("hex")}`;
let count = 0;
export const tokenName = (label: string) => `${prefix}-${label}-${++count}`;

/** The time in `ms` milliseconds, in the form that Cloudflare takes. */
export const time = (ms: number) =>
  new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, "Z");
export const hour = 3600_000;

export const unknownId = "0".repeat(32);

const created: string[] = [];
export const track = (id: string) => created.push(id);

/**
 * Creates a token that expires in an hour, with the KV read policy, and any
 * other members of `input`.
 */
export async function makeToken(
  label: string,
  input: Partial<CreateUserTokenInput> = {},
) {
  const result = await tokens.createUserToken({
    name: tokenName(label),
    policies: [kvReadPolicy()],
    expires_on: time(hour),
    ...input,
  });
  created.push(result.id);
  return result;
}

export const read = (token_id: string) => tokens.getUserToken({ token_id });

/** Every token of the user, also those that expired. */
export const listAll = async () =>
  (await tokens.listUserTokens({ per_page: 1000, include_expired: true }))
    .result;

/** Deletes the tokens of this file, then fails if one is left. */
export async function deleteTokens() {
  const ids = created.splice(0);
  const named = (await listAll()).filter((t) => t.name?.startsWith(prefix));
  for (const token_id of new Set([...ids, ...named.map((t) => t.id)])) {
    await tokens.deleteUserToken({ token_id }).catch((error: unknown) => {
      if (!(error instanceof CloudflareError) || error.status !== 404) {
        throw error;
      }
    });
  }
  const left = (await listAll()).filter(
    (t) => ids.includes(t.id) || t.name?.startsWith(prefix),
  );
  expect(left.map((t) => t.name)).toEqual([]);
}

/** The status, code and message of the refusal. */
export async function refusal(promise: Promise<unknown>) {
  const { status, code, message } = await failure(promise);
  return { status, code, message };
}

export const invalid = (message: string) => ({
  status: 400,
  code: "1001",
  message,
});

export const zoneReadGroup = "c8fed203ed3043cba015a93ad1616f1f";
