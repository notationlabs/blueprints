import { afterAll, expect, test } from "vitest";
import {
  accountId,
  accountResource,
  deleteTokens,
  failure,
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
