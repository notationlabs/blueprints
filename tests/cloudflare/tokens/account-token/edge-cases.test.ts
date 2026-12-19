import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { afterAll, expect, test } from "vitest";
import {
  accountId,
  accountResource,
  deleteTokens,
  failure,
  kvReadPolicy,
  makeToken,
  tokenName,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const read = (token_id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id });

test("a PUT whose policy has an empty map as a resource's value is refused with 400, code 1001, and still applies its other members, and keeps the policies", async () => {
  const { id } = await makeToken("partial");
  const before = await read(id);
  const name = tokenName("applied");
  const error = await failure(
    tokens.updateAccountToken({
      account_id: accountId,
      token_id: id,
      name,
      policies: [
        {
          effect: "allow",
          // Zone Read
          permission_groups: [{ id: "c8fed203ed3043cba015a93ad1616f1f" }],
          resources: { [accountResource]: {} },
        },
      ],
    }),
  );
  expect(error).toMatchObject({
    status: 400,
    code: "1001",
    message: "Empty or missing scopes for new subject group",
  });
  const after = await read(id);
  expect(after).toEqual({ ...before, name, modified_on: after.modified_on });
});

test("a create with an expires_on a minute ago gives an expired token that GET returns, and that the list has with include_expired", async () => {
  const expires_on = new Date(Date.now() - 60_000)
    .toISOString()
    .replace(/\.\d+Z$/, "Z");
  const { id, status } = await makeToken("recent", { expires_on });
  expect(status).toBe("expired");
  expect(await read(id)).toMatchObject({ status: "expired", expires_on });
  const { result } = await tokens.listAccountTokens({
    account_id: accountId,
    per_page: 1000,
    include_expired: true,
  });
  expect(result.map((token) => token.id)).toContain(id);
});

test("a PUT with another member that is refused with code 400 or 1001 changes nothing", async () => {
  const { id } = await makeToken("refused");
  const before = await read(id);
  const good = kvReadPolicy();
  const nobody = "0".repeat(32);
  for (const [code, member] of [
    ["400", { expires_on: "2031-01-01" }],
    ["400", { status: "x" }],
    ["400", { policies: [{ ...good, effect: "x" }] }],
    ["400", { policies: [{ ...good, permission_groups: [] }] }],
    ["1001", { expires_on: "2020-01-01T00:00:00Z" }],
    ["1001", { condition: { request_ip: {} } }],
    ["1001", { condition: { request_ip: { in: ["x"] } } }],
    ["1001", { policies: [{ ...good, id: nobody }] }],
    ["1001", { policies: [{ ...good, permission_groups: [{ id: nobody }] }] }],
    ["1001", { policies: [{ ...good, resources: { odd: "*" } }] }],
    [
      "1001",
      { policies: [{ ...good, resources: { [accountResource]: "x" } }] },
    ],
  ] as const) {
    const error = await failure(
      call("PUT /accounts/{account_id}/tokens/{token_id}", {
        path: { account_id: accountId, token_id: id },
        body: { name: tokenName("applied"), ...member },
      }),
    );
    expect(error, JSON.stringify(member)).toMatchObject({ status: 400, code });
    expect(await read(id)).toEqual(before);
  }
});
