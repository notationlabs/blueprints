import { afterAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  errorsOf,
  failure,
  kvReadGroup,
  kvReadPolicy,
  makeToken,
  tokenName,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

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

const rules = (shown: string, ...broken: string[]) =>
  [
    `- These rules must pass for ${shown}`,
    ...broken.map((rule) => `  - ${rule}`),
  ].join("\n");

test("a create without policies is refused with 400 and code 400, and creates no token", async () => {
  const name = tokenName("no-policies");
  const error = await refused({ name });
  expect(error.message).toBe(
    rules(`\`{ "name": "${name}" }\``, "policies must be present"),
  );
  expectError(error, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message:
      "- These rules must pass for {request}\n  - policies must be present",
  });
  expect((await listed()).map((token) => token.name)).not.toContain(name);
});

test("the rules of the request's members are reported together in one error, one line each", async () => {
  const empty = await refused({});
  expect(empty.message).toBe(
    rules("`{ }`", "name must be present", "policies must be present"),
  );
  expectError(empty, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message: "- These rules must pass for {request}\n  - {rule}\n  - {rule2}",
  });

  const emptyName = await refused({ name: "" });
  expect(emptyName.message).toBe(
    rules(
      '`{ "name": "" }`',
      "name must have a length between 1 and 120",
      "policies must be present",
    ),
  );
});

test("the request's own members are checked before its policies: a bad name and a bad effect give only the name's rule", async () => {
  const error = await refused({
    name: "",
    policies: [{ ...kvReadPolicy(), effect: "maybe" }],
  });
  expect(error.message).toBe(
    rules(
      '`{ "name": "", "policies": { { "effect": "maybe", "permission_groups": ..., "resources": ... } } }`',
      "name must have a length between 1 and 120",
    ),
  );
});

test("policies that aren't a list are refused with 400 and code 400, with a message that shows a value of the object, and create no token", async () => {
  const name = tokenName("policies-object");
  const error = await refused({ name, policies: kvReadPolicy() });
  expect(error.message).toBe(
    rules('"allow"', "effect must be present", "resources must be present"),
  );
  expect((await listed()).map((token) => token.name)).not.toContain(name);
});

test("status disabled in the POST is ignored: the token is created active", async () => {
  const created = await makeToken("disabled", { status: "disabled" } as never);
  expect(created.status).toBe("active");
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.status).toBe("active");
});

test("unknown members of the request are ignored: the token is created and returned without them", async () => {
  const created = await makeToken("unknown", { colour: "blue" } as never);
  expect(created).not.toHaveProperty("colour");
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read).not.toHaveProperty("colour");
  expect(read.policies).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      effect: "allow",
      resources: kvReadPolicy().resources,
      permission_groups: [{ id: kvReadGroup, name: "Workers KV Storage Read" }],
    },
  ]);
});
