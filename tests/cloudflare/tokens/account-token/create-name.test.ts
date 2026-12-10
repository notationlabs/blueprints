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
  track,
} from "./helpers.ts";

afterAll(deleteTokens);

// Sends `body` as the create's input as it is, which the client's types may
// refuse.
const create = (body: Record<string, unknown>) =>
  tokens.createAccountToken({ account_id: accountId, ...body } as never);

// Awaits a create that must fail, and checks that the answer has one error.
async function refused(body: Record<string, unknown>) {
  const error = await failure(create(body));
  expect(errorsOf(error.body)).toHaveLength(1);
  return error;
}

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

test("a create without a name, or with a name that isn't a string, is refused with 400 and code 400, and creates no token", async () => {
  const before = new Set((await listed()).map((token) => token.id));

  const missing = await refused({ policies: [kvReadPolicy()] });
  expect(missing.message).toBe(
    `- These rules must pass for \`{ "policies": ${policyShown} }\`\n  - name must be present`,
  );
  expectError(missing, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message: "- These rules must pass for {request}\n  - name must be present",
  });

  const number = await refused({ name: 5, policies: [kvReadPolicy()] });
  expect(number.message).toBe(
    `- These rules must pass for \`{ "name": 5, "policies": ${policyShown} }\`\n  - name must be of type string`,
  );
  expectError(number, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message:
      "- These rules must pass for {request}\n  - name must be of type string",
  });

  // A token created without a name would be listed without one.
  const added = (await listed()).filter((token) => !before.has(token.id));
  expect(added.filter((token) => token.name == null)).toEqual([]);
});

test("a name of 1 to 120 characters is accepted, and an empty name or one of 121 characters is refused with 400 and code 400, and creates no token", async () => {
  const longest = tokenName("n120").padEnd(120, "a");
  const created = await makeToken("unused", { name: longest });
  expect(created.name).toBe(longest);

  const tooLong = tokenName("n121").padEnd(121, "a");
  const long = await refused({ name: tooLong, policies: [kvReadPolicy()] });
  expect(long.message).toBe(
    `- These rules must pass for \`{ "name": "${tooLong}", "policies": ${policyShown} }\`\n  - name must have a length between 1 and 120`,
  );
  expectError(long, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message:
      "- These rules must pass for {request}\n  - name must have a length between 1 and 120",
  });

  const empty = await refused({ name: "", policies: [kvReadPolicy()] });
  expect(empty.message).toBe(
    `- These rules must pass for \`{ "name": "", "policies": ${policyShown} }\`\n  - name must have a length between 1 and 120`,
  );

  expect((await listed()).map((token) => token.name)).not.toContain(tooLong);
});

test("a name of only whitespace is accepted, and the token is returned by the POST, GET and the list with the name null", async () => {
  const created = await tokens.createAccountToken({
    account_id: accountId,
    name: "   ",
    policies: [kvReadPolicy()],
  });
  track(created.id);
  expect(created.name).toBeNull();

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.name).toBeNull();

  const item = (await listed()).find((token) => token.id === created.id);
  expect(item).toBeDefined();
  expect(item!.name).toBeNull();
});

test("whitespace around a name is trimmed: the POST and GET return the name without it", async () => {
  const name = tokenName("trim");
  const created = await makeToken("unused", { name: `  ${name}  ` });
  expect(created.name).toBe(name);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.name).toBe(name);
});

test("a name with non-ASCII characters and an emoji is stored and returned as sent", async () => {
  const name = tokenName("ü-東京-😀");
  const created = await makeToken("unused", { name });
  expect(created.name).toBe(name);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.name).toBe(name);
});

test("names aren't unique: a second token with the name of another is created, with its own id", async () => {
  const name = tokenName("same");
  const first = await makeToken("unused", { name });
  const second = await makeToken("unused", { name });
  expect(second.name).toBe(name);
  expect(second.id).not.toBe(first.id);

  const named = (await listed()).filter((token) => token.name === name);
  expect(named.map((token) => token.id).sort()).toEqual(
    [first.id, second.id].sort(),
  );
});

test("a PUT with a name of only whitespace is accepted and keeps the token's name: the PUT's answer and the next GET give the name from before", async () => {
  const created = await makeToken("ws-put");
  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    name: "   ",
    policies: [kvReadPolicy()],
  });
  expect(updated.name).toBe(created.name);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.name).toBe(created.name);
});

test("a PUT to a token whose name is null, without a name or with a name of only whitespace, answers with the name null, and the next GET gives null", async () => {
  const created = await tokens.createAccountToken({
    account_id: accountId,
    name: "   ",
    policies: [kvReadPolicy()],
  });
  track(created.id);
  expect(created.name).toBeNull();

  for (const name of [undefined, "  "]) {
    const updated = await tokens.updateAccountToken({
      account_id: accountId,
      token_id: created.id,
      policies: [kvReadPolicy()],
      ...(name === undefined ? {} : { name }),
    });
    expect(updated.name).toBeNull();

    const read = await tokens.getAccountToken({
      account_id: accountId,
      token_id: created.id,
    });
    expect(read.name).toBeNull();
  }
});
