import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteTokens,
  failure,
  makeToken,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const put = (token_id: string, body: unknown) =>
  call("PUT /accounts/{account_id}/tokens/{token_id}", {
    path: { account_id: accountId, token_id },
    body,
  });

const read = (token_id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id });

const condition = {
  request_ip: { in: ["192.0.2.0/24"], not_in: ["192.0.2.1/32"] },
};

test("a PUT with condition {} or condition null removes the condition, and GET then has no condition", async () => {
  for (const sent of [{}, null]) {
    const created = await makeToken("un-cond", { condition });
    const { result } = await put(created.id, { condition: sent });
    expect(result).not.toHaveProperty("condition");
    const got = await read(created.id);
    expect(got).not.toHaveProperty("condition");
    expect(got.policies).toEqual(created.policies);
  }
});

test("a PUT's condition replaces the whole condition: request_ip with only in: [] drops not_in, and GET then returns in: []", async () => {
  const created = await makeToken("un-in", { condition });

  const { result } = await put(created.id, {
    condition: { request_ip: { in: [] } },
  });

  expect((result as { condition: unknown }).condition).toEqual({
    request_ip: { in: [] },
  });
  expect((await read(created.id)).condition).toEqual({
    request_ip: { in: [] },
  });

  await put(created.id, {
    condition: { request_ip: { not_in: ["10.0.0.0/8"] } },
  });
  expect((await read(created.id)).condition).toEqual({
    request_ip: { not_in: ["10.0.0.0/8"] },
  });
});

test('a PUT with condition {request_ip: {}} fails with 400, code 1001, invalid "request_ip" expression found in condition, and keeps the condition', async () => {
  const created = await makeToken("un-ipempty", { condition });

  expectError(
    await failure(put(created.id, { condition: { request_ip: {} } })),
    CloudflareError,
    {
      kind: "invalid input",
      code: "1001",
      status: 400,
      message: 'invalid "request_ip" expression found in condition',
    },
  );
  expect((await read(created.id)).condition).toEqual(condition);
});

test('a PUT with expires_on or not_before set to null or "" removes it, and GET then has no such member', async () => {
  for (const member of ["expires_on", "not_before"] as const) {
    for (const sent of [null, ""]) {
      const created = await makeToken("un-time", {
        expires_on: "2030-01-01T00:00:00Z",
        not_before: "2020-01-01T00:00:00Z",
      });
      const other = member === "expires_on" ? "not_before" : "expires_on";

      const { result } = await put(created.id, { [member]: sent });

      expect(result).not.toHaveProperty(member);
      const got = await read(created.id);
      expect(got).not.toHaveProperty(member);
      expect(got[other]).toBe(created[other]);
    }
  }
});
