import { randomBytes } from "node:crypto";
import { beforeAll, expect } from "vitest";
import {
  Tokens,
  type CreateUserTokenInput,
} from "../../../../blueprints/cloudflare/tokens.ts";
import {
  call,
  CloudflareError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { accountId, failure } from "../../helpers.ts";
import { kvReadPolicy } from "../account-token/helpers.ts";

export { accountId, failure, settle } from "../../helpers.ts";
export {
  accountResource,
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

const created: string[] = [];
export const track = (id: string) => created.push(id);

/**
 * A call with members that the client doesn't take. A token that it creates
 * is tracked, also when the test expects a refusal.
 */
export const raw = async (
  operation: string,
  body?: unknown,
  token_id?: string,
) => {
  const result = (
    await call(
      operation,
      {
        path: token_id === undefined ? {} : { token_id },
        ...(body === undefined ? {} : { body }),
      },
      { token },
    )
  )?.result as any;
  if (operation === create && result?.id) track(result.id);
  return result;
};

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

// A user can have 50 tokens, and the user of the tests has others.
beforeAll(async () => {
  expect((await listAll()).length).toBeLessThan(30);
});

/**
 * The status that the list of the account's KV namespaces answers. It accepts
 * any token that a policy does not deny it to, also one without policies.
 * Every refused value must get code 10000.
 */
export async function kvListStatus(value: string) {
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/storage/kv/namespaces`,
    { headers: { Authorization: `Bearer ${value}` } },
  );
  if (response.status === 401) {
    const { errors } = await response.json();
    expect(errors[0]).toMatchObject({
      code: 10000,
      message: "Authentication error",
    });
  }
  return response.status;
}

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

/** Deletes a token, which may already be gone. */
export const remove = (token_id: string) =>
  tokens.deleteUserToken({ token_id }).catch((error: unknown) => {
    if (!(error instanceof CloudflareError) || error.status !== 404) {
      throw error;
    }
  });

/**
 * Deletes the tokens of this file, then fails if one is left. It tries every
 * token, also when the list or another delete fails.
 */
export async function deleteTokens() {
  const ids = new Set(created.splice(0));
  const failures: unknown[] = [];
  const attempt = (promise: Promise<unknown>) =>
    promise.catch((error: unknown) => failures.push(error));
  const ours = async () =>
    (await listAll()).filter(
      (t) => ids.has(t.id) || t.name?.startsWith(prefix),
    );
  for (const id of ids) await attempt(remove(id));
  await attempt(
    ours().then(async (left) => {
      for (const { id } of left) await attempt(remove(id));
    }),
  );
  await attempt(
    ours().then((left) => expect(left.map((t) => t.name)).toEqual([])),
  );
  if (failures.length > 0) {
    throw new AggregateError(failures, "the cleanup of the tokens failed");
  }
}

/** The status, code and message of the refusal. */
export async function refusal(promise: Promise<unknown>) {
  const { status, code, message } = await failure(promise);
  return { status, code, message };
}

/**
 * The refusal of a PUT with `body`. The PUT also changes another member, so
 * that a read shows whether a refused PUT applies the rest.
 */
export const refusedPut = (token_id: string, body: Record<string, unknown>) =>
  refusal(
    raw(
      update,
      "name" in body
        ? { expires_on: time(2 * hour), ...body }
        : { name: tokenName("applied"), ...body },
      token_id,
    ),
  );

export const invalid = (message: string) => ({
  status: 400,
  code: "1001",
  message,
});

export const zoneReadGroup = "c8fed203ed3043cba015a93ad1616f1f";
