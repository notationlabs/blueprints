import { afterAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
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

// Awaits a create of a token named `name` with `condition` that must fail,
// and checks that the answer has one error.
async function refused(name: string, condition: unknown) {
  const error = await failure(
    tokens.createAccountToken({
      account_id: accountId,
      name,
      policies: [kvReadPolicy()],
      condition,
    } as never),
  );
  expect(errorsOf(error.body)).toHaveLength(1);
  return error;
}

// The names of every token of the account, from every page of the list.
async function listedNames() {
  const names: (string | null | undefined)[] = [];
  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
    });
    names.push(...result.map((token) => token.name));
    if (page >= result_info.total_pages) break;
  }
  return names;
}

// Creates a token with `condition`, and returns the token as the POST and GET
// return it.
async function createAndRead(label: string, condition: unknown) {
  const created = await makeToken(label, { condition: condition as never });
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  return { created, read };
}

test("request_ip with in and not_in lists of IPv4 and IPv6 CIDRs is returned by the POST and GET as sent", async () => {
  const condition = {
    request_ip: {
      in: ["192.0.2.0/24", "2001:db8::/32"],
      not_in: ["192.0.2.1/32"],
    },
  };
  const { created, read } = await createAndRead("ip", condition);
  expect(created.condition).toEqual(condition);
  expect(read.condition).toEqual(condition);
});

test("request_ip with only in is returned with only in", async () => {
  const condition = { request_ip: { in: ["192.0.2.0/24"] } };
  const { created, read } = await createAndRead("ip-in", condition);
  expect(created.condition).toEqual(condition);
  expect(read.condition).toEqual(condition);
});

test("a CIDR with host bits set or in upper case is stored as sent, not made canonical", async () => {
  const condition = { request_ip: { in: ["10.1.2.3/8", "2001:DB8::1/32"] } };
  const { created, read } = await createAndRead("ip-host-bits", condition);
  expect(created.condition).toEqual(condition);
  expect(read.condition).toEqual(condition);
});

test("empty in and not_in lists are accepted and returned as empty lists", async () => {
  const condition = { request_ip: { in: [], not_in: [] } };
  const { created, read } = await createAndRead("ip-empty", condition);
  expect(created.condition).toEqual(condition);
  expect(read.condition).toEqual(condition);
});

test("a token created with condition {}, or without a condition, is returned by the POST and GET without a condition member", async () => {
  for (const input of [{ condition: {} }, {}]) {
    const created = await makeToken("no-condition", input);
    expect(created).not.toHaveProperty("condition");
    const read = await tokens.getAccountToken({
      account_id: accountId,
      token_id: created.id,
    });
    expect(read).not.toHaveProperty("condition");
  }
});

test("an entry of in or not_in that isn't a CIDR, such as an IP without a prefix length, is refused with 400 and code 1001, naming the first such entry, and creates no token", async () => {
  const names: string[] = [];
  const check = async (label: string, condition: unknown, cidr: string) => {
    const name = tokenName(label);
    names.push(name);
    const error = await refused(name, condition);
    expect(error.message).toBe(`invalid CIDR: "${cidr}"`);
    expectError(error, CloudflareInvalidInputError, {
      code: "1001",
      status: 400,
      message: 'invalid CIDR: "{cidr}"',
    });
  };

  await check("ipv4", { request_ip: { in: ["192.0.2.7"] } }, "192.0.2.7");
  await check("ipv6", { request_ip: { in: ["2001:db8::1"] } }, "2001:db8::1");
  await check(
    "octet",
    { request_ip: { not_in: ["300.0.0.0/8"] } },
    "300.0.0.0/8",
  );
  await check("prefix", { request_ip: { in: ["10.0.0.0/33"] } }, "10.0.0.0/33");
  await check("two", { request_ip: { in: ["nope", "bad"] } }, "nope");

  const listed = await listedNames();
  for (const name of names) expect(listed).not.toContain(name);
});

test("request_ip without in or not_in is refused with 400 and code 1001, and creates no token", async () => {
  const name = tokenName("ip-none");
  const error = await refused(name, { request_ip: {} });
  expectError(error, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message: 'invalid "request_ip" expression found in condition',
  });
  expect(await listedNames()).not.toContain(name);
});
