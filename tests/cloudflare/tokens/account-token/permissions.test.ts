import { afterAll, beforeAll, expect, test } from "vitest";
import {
  Tokens,
  type CreateAccountTokenInput,
} from "../../../../blueprints/cloudflare/tokens.ts";
import { CloudflarePermissionError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
  deleteTokens,
  errorsOf,
  failure,
  kvListStatus,
  kvReadGroup,
  kvReadPolicy,
  makeToken,
  pollUntil,
  settle,
  tokenName,
  tokens,
  track,
} from "./helpers.ts";

afterAll(deleteTokens);

// The permission groups `Account API Tokens Read` and `Account API Tokens
// Write`.
const tokensReadGroup = "eb56a6953c034b9d97dd838155666f06";
const tokensWriteGroup = "5bc3f8b21c554832afc660159ab75fa4";

const inAnHour = () =>
  new Date(Date.now() + 3600_000).toISOString().replace(/\.\d+Z$/, "Z");

const policyOf = (...groups: string[]) => ({
  effect: "allow" as const,
  permission_groups: groups.map((id) => ({ id })),
  resources: { [accountResource]: "*" },
});

// Every token of the account whose name is `name`.
async function named(name: string) {
  const found = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
    });
    found.push(...result.filter((t) => t.name === name));
    if (page >= result_info.total_pages) break;
  }
  return found;
}

// A token that the main token created, which the scoped tokens try to read
// and change.
let target: Awaited<ReturnType<typeof makeToken>>;
let readOnly: Tokens;
let kvOnly: Tokens;

beforeAll(async () => {
  target = await makeToken("perm-target", { expires_on: inAnHour() });
  const read = await makeToken("perm-read", {
    policies: [policyOf(tokensReadGroup)],
    expires_on: inAnHour(),
  });
  const kv = await makeToken("perm-kv", { expires_on: inAnHour() });
  readOnly = new Tokens({ token: read.value });
  kvOnly = new Tokens({ token: kv.value });

  // A new token is refused for some seconds after it is created.
  await pollUntil(
    async () =>
      (
        await settle(
          readOnly.getAccountToken({
            account_id: accountId,
            token_id: target.id,
          }),
        )
      ).ok,
  );
  await pollUntil(async () => (await kvListStatus(kv.value)) === 200);
  await pollUntil(async () => (await kvListStatus(target.value)) === 200);
});

const unauthorized = {
  code: "9109",
  status: 403,
  message: "Unauthorized to access requested resource",
};

// Expects that `promise` is refused as unauthorized, with that one error.
async function expectUnauthorized(promise: Promise<unknown>) {
  const error = await failure(promise);
  expectError(error, CloudflarePermissionError, unauthorized);
  expect(errorsOf(error.body)).toEqual([
    { code: 9109, message: "Unauthorized to access requested resource" },
  ]);
}

// Tries every call that changes a token with `client`, expects each to be
// refused as unauthorized, and that the target and the account are as they
// were.
async function expectChangesRefused(client: Tokens) {
  const before = await tokens.getAccountToken({
    account_id: accountId,
    token_id: target.id,
  });
  const name = tokenName("perm-refused");
  const create: CreateAccountTokenInput = {
    account_id: accountId,
    name,
    policies: [kvReadPolicy()],
    expires_on: inAnHour(),
  };
  await expectUnauthorized(client.createAccountToken(create));
  await expectUnauthorized(
    client.updateAccountToken({
      account_id: accountId,
      token_id: target.id,
      name: `${target.name}-renamed`,
      policies: [kvReadPolicy()],
    }),
  );
  await expectUnauthorized(
    client.rollAccountToken({ account_id: accountId, token_id: target.id }),
  );
  await expectUnauthorized(
    client.deleteAccountToken({ account_id: accountId, token_id: target.id }),
  );

  expect(await named(name)).toEqual([]);
  expect(
    await tokens.getAccountToken({
      account_id: accountId,
      token_id: target.id,
    }),
  ).toEqual(before);
  // The target's value still authenticates, so it wasn't rolled.
  expect(await kvListStatus(target.value)).toBe(200);
}

test("a token created through the API can't be given Account API Tokens Write: the POST is refused with 400, code 1001, and creates no token", async () => {
  for (const groups of [
    [tokensWriteGroup],
    [tokensReadGroup, tokensWriteGroup],
    [kvReadGroup, tokensWriteGroup],
  ]) {
    const name = tokenName("perm-write");
    const result = await settle(
      tokens.createAccountToken({
        account_id: accountId,
        name,
        policies: [policyOf(...groups)],
        expires_on: inAnHour(),
      }),
    );
    // Deleted in afterAll if the POST did create it.
    if (result.ok) track(result.body.id);
    expect(result.ok).toBe(false);
    if (result.ok) continue;
    expectError(result.error, CloudflarePermissionError, {
      code: "1001",
      status: 400,
      message:
        "sub-token is not allowed to have permissions to manage other tokens",
    });
    expect(errorsOf(result.error.body)).toEqual([
      {
        code: 1001,
        message:
          "sub-token is not allowed to have permissions to manage other tokens",
      },
    ]);
    expect(await named(name)).toEqual([]);
  }
});

test("a token with only Account API Tokens Read reads a token and the list, and is refused POST, PUT, roll and DELETE with 403, code 9109, which change nothing", async () => {
  expect(
    await readOnly.getAccountToken({
      account_id: accountId,
      token_id: target.id,
    }),
  ).toEqual(
    await tokens.getAccountToken({
      account_id: accountId,
      token_id: target.id,
    }),
  );

  const { result } = await readOnly.listAccountTokens({
    account_id: accountId,
    per_page: 50,
  });
  expect(result.length).toBeGreaterThan(0);

  await expectChangesRefused(readOnly);
});

test("a token without Account API Tokens permissions is refused every call, GET item and list included, with 403, code 9109, which change nothing", async () => {
  await expectUnauthorized(
    kvOnly.getAccountToken({ account_id: accountId, token_id: target.id }),
  );
  await expectUnauthorized(kvOnly.listAccountTokens({ account_id: accountId }));
  await expectChangesRefused(kvOnly);
});

test("a token with only Account API Tokens Read lists the permission groups, and a token without Account API Tokens permissions is refused the list with 403, code 9109", async () => {
  // The same groups as the main token gets. `is_selectable` differs, as it
  // is whether the caller can give the group.
  const ids = (groups: { id: string }[]) => groups.map((g) => g.id).sort();
  const groups = await readOnly.listPermissionGroups({ account_id: accountId });
  expect(ids(groups)).toEqual(
    ids(await tokens.listPermissionGroups({ account_id: accountId })),
  );
  await expectUnauthorized(
    kvOnly.listPermissionGroups({ account_id: accountId }),
  );
});
