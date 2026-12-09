import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvReadPolicy,
  makeToken,
  tokenName,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

// Every token of the account, from every page of the list.
async function listed() {
  const all: Awaited<
    ReturnType<typeof tokens.listAccountTokens>
  >["result"][number][] = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
    });
    all.push(...result);
    if (page >= result_info.total_pages) break;
  }
  return all;
}

// How Cloudflare shows the KV read policy in the message of a refused create.
const policyShown =
  '{ { "effect": "allow", "permission_groups": ..., "resources": ... } }';

test("an expires_on or not_before other than YYYY-MM-DDTHH:MM:SSZ, such as one with milliseconds, an offset, no zone, or only a date, is refused with 400 and code 400, and creates no token", async () => {
  const names: string[] = [];
  const check = async (member: "expires_on" | "not_before", value: string) => {
    const name = tokenName("time");
    names.push(name);
    const error = await failure(
      tokens.createAccountToken({
        account_id: accountId,
        name,
        policies: [kvReadPolicy()],
        [member]: value,
      }),
    );
    expect(errorsOf(error.body)).toHaveLength(1);
    expect(error.message).toBe(
      `- These rules must pass for \`{ "name": "${name}", "policies": ${policyShown}, "${member}": "${value}" }\`\n  - ${member} must be a valid date/time in the format "2005-12-30T01:02:03Z"`,
    );
    expectError(error, CloudflareInvalidInputError, {
      code: "400",
      status: 400,
      message: `- These rules must pass for {request}\n  - {member} must be a valid date/time in the format "2005-12-30T01:02:03Z"`,
    });
  };

  for (const value of [
    "2027-01-01T00:00:00.123Z",
    "2027-01-01T00:00:00+01:00",
    "2027-01-01T00:00:00",
    "2027-01-01",
    "garbage",
  ]) {
    await check("expires_on", value);
  }
  await check("not_before", "2027-01-01T00:00:00.123Z");
  await check("not_before", "garbage");

  const listedNames = (await listed()).map((token) => token.name);
  for (const name of names) expect(listedNames).not.toContain(name);
});

test("expires_on and not_before are returned by the POST and GET as sent", async () => {
  const times = {
    not_before: "2027-01-01T00:00:00Z",
    expires_on: "2028-01-01T00:00:00Z",
  };
  const created = await makeToken("times", times);
  expect(created).toMatchObject({ ...times, status: "active" });
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read).toMatchObject({ ...times, status: "active" });
});

test("a not_before after expires_on, or equal to it, is accepted and returned as sent", async () => {
  for (const times of [
    { not_before: "2028-01-01T00:00:00Z", expires_on: "2027-01-01T00:00:00Z" },
    { not_before: "2027-01-01T00:00:00Z", expires_on: "2027-01-01T00:00:00Z" },
  ]) {
    const created = await makeToken("after", times);
    expect(created).toMatchObject({ ...times, status: "active" });
    const read = await tokens.getAccountToken({
      account_id: accountId,
      token_id: created.id,
    });
    expect(read).toMatchObject({ ...times, status: "active" });
  }
});

test("a not_before in the past is accepted and returned as sent, with the token active", async () => {
  const not_before = "2020-01-01T00:00:00Z";
  const created = await makeToken("past-start", { not_before });
  expect(created).toMatchObject({ not_before, status: "active" });
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read).toMatchObject({ not_before, status: "active" });
});

test("a token created without expires_on and not_before, or with both null, is returned by the POST and GET without them", async () => {
  for (const input of [{}, { expires_on: null, not_before: null }]) {
    const created = await makeToken("no-times", input as never);
    expect(created).not.toHaveProperty("expires_on");
    expect(created).not.toHaveProperty("not_before");
    const read = await tokens.getAccountToken({
      account_id: accountId,
      token_id: created.id,
    });
    expect(read).not.toHaveProperty("expires_on");
    expect(read).not.toHaveProperty("not_before");
  }
});

// A DELETE of the token answered 404 in most runs and 200 in one, so the test
// doesn't check it. makeToken registers the token for deletion.
test("a create with expires_on in the past succeeds with status expired, and the token can't then be read or listed, also with include_expired", async () => {
  const expires_on = "2020-01-01T00:00:00Z";
  const created = await makeToken("past-expiry", { expires_on });
  expect(created).toMatchObject({ expires_on, status: "expired" });
  expect(created.value).toMatch(/^cfat_/);

  const notFound = {
    code: "1003",
    status: 404,
    message: "token not found",
  };
  const read = await failure(
    call("GET /accounts/{account_id}/tokens/{token_id}", {
      path: { account_id: accountId, token_id: created.id },
    }),
  );
  expectError(read, CloudflareError, notFound);

  expect((await listed()).map((token) => token.id)).not.toContain(created.id);
  const { result } = await tokens.listAccountTokens({
    account_id: accountId,
    per_page: 1000,
    include_expired: true,
  });
  expect(result.map((token) => token.id)).not.toContain(created.id);
});
