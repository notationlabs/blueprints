import { expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { accountId, tokens } from "./helpers.ts";

const list = (query: { name?: string; scope?: string } = {}) =>
  tokens.listUserPermissionGroups(query);

test("the list has every group in one answer, without result_info, each with id, name, description, scopes, category and is_selectable, which is true for all, and a category that some have as null", async () => {
  const answer = await call(
    "GET /user/tokens/permission_groups",
    { query: { per_page: 5, page: 2 } },
    { token: process.env.CLOUDFLARE_USER_TOKENS_API_TOKEN },
  );
  expect(answer).not.toHaveProperty("result_info");
  const groups = await list();
  expect(answer!.result).toEqual(groups);
  expect(groups.length).toBeGreaterThan(100);
  for (const group of groups) {
    expect(Object.keys(group).sort()).toEqual([
      "category",
      "description",
      "id",
      "is_selectable",
      "name",
      "scopes",
    ]);
    expect(group.id).toMatch(/^[0-9a-f]{32}$/);
    expect(group.is_selectable).toBe(true);
  }
  expect(groups.some((group) => group.category === null)).toBe(true);
});

test("the list has the groups of the account's list, and also groups scoped to the user", async () => {
  const own = await list();
  const account = await new Tokens().listPermissionGroups({
    account_id: accountId,
  });
  const ids = new Set(own.map((group) => group.id));
  expect(account.filter((group) => !ids.has(group.id))).toEqual([]);
  const accountIds = new Set(account.map((group) => group.id));
  const extra = own.filter((group) => !accountIds.has(group.id));
  expect(extra.length).toBeGreaterThan(0);
  expect(new Set(extra.flatMap((group) => group.scopes))).toEqual(
    new Set(["com.cloudflare.api.user"]),
  );
});

test("name matches a whole name, with case, scope matches one scope, and both together narrow the list", async () => {
  const name = "Logs Read";
  const zone = "com.cloudflare.api.account.zone";
  const named = await list({ name });
  // Groups with the same name differ by their scopes.
  expect(named.map((group) => group.name)).toEqual([name, name]);
  expect(new Set(named.map((group) => group.scopes.join())).size).toBe(2);
  const both = await list({ name, scope: zone });
  expect(both).toEqual(named.filter((g) => g.scopes.includes(zone)));
  expect(both).toHaveLength(1);
  for (const group of await list({ scope: zone })) {
    expect(group.scopes).toContain(zone);
  }
  for (const query of [
    { name: "logs read" },
    { name: "Logs" },
    { name: " Logs Read" },
    { scope: "x" },
  ]) {
    expect(await list(query)).toEqual([]);
  }
  const comma = "Access: Organizations, Identity Providers, and Groups Read";
  expect((await list({ name: comma })).length).toBeGreaterThan(0);
  expect(await list({ name: "" })).toEqual(await list());
});
