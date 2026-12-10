import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import type { ListPermissionGroupsOutput } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  call,
  CloudflareInvalidInputError,
  CloudflarePermissionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
  deleteTokens,
  errorsOf,
  failure,
  makeToken,
  tokens,
} from "./helpers.ts";

afterAll(deleteTokens);

const list = "GET /accounts/{account_id}/tokens/permission_groups";

const account = "com.cloudflare.api.account";
const zone = "com.cloudflare.api.account.zone";

// Every permission group, as the list without filters answers them.
let every: ListPermissionGroupsOutput;

beforeAll(async () => {
  every = await tokens.listPermissionGroups({ account_id: accountId });
});

const named = (name: string) =>
  tokens.listPermissionGroups({ account_id: accountId, name });

const byId = (groups: ListPermissionGroupsOutput) =>
  groups.map((g) => g.id).sort();

test("the list answers every permission group in one answer, without result_info, each with id, name, description, scopes, category and is_selectable", async () => {
  const answer = await call<Record<string, unknown>>(list, {
    path: { account_id: accountId },
  });
  expect(answer).toMatchObject({ success: true, errors: [], messages: [] });
  expect(answer).not.toHaveProperty("result_info");
  expect(answer.result).toEqual(every);

  // Hundreds of groups, each with an ID of its own.
  expect(every.length).toBeGreaterThan(100);
  expect(new Set(every.map((g) => g.id)).size).toBe(every.length);
  for (const group of every) {
    expect(Object.keys(group).sort()).toEqual([
      "category",
      "description",
      "id",
      "is_selectable",
      "name",
      "scopes",
    ]);
    expect(group.id).toMatch(/^[0-9a-f]{32}$/);
    expect(typeof group.name).toBe("string");
    expect(typeof group.description).toBe("string");
    expect(typeof group.is_selectable).toBe("boolean");
    expect(group.scopes.length).toBeGreaterThan(0);
    for (const scope of group.scopes) expect(typeof scope).toBe("string");
  }
  // A group the tests use: Workers KV Storage Read, scoped to the account.
  expect(every).toContainEqual(
    expect.objectContaining({
      id: "8b47d2786a534c08a1f94ee8f9f599ef",
      name: "Workers KV Storage Read",
      scopes: [account],
    }),
  );
  // Most groups have a category; some, such as Page Shield Write, have null.
  const categories = new Set(every.map((g) => g.category));
  expect(categories).toContain("developer_platform");
  expect(categories).toContain(null);
  const pageShieldWrite = every.filter((g) => g.name === "Page Shield Write");
  expect(pageShieldWrite.length).toBeGreaterThan(0);
  for (const group of pageShieldWrite) expect(group.category).toBeNull();
  const known: unknown[] = [
    "developer_platform",
    "ai_and_machine_learning",
    "dns_and_zones",
    "app_security",
    "rules_and_configuration",
    "cloudflare_one_and_zero_trust",
    "analytics_and_logs",
    "network_services",
    "media",
    "email_and_messaging",
    "cache_and_performance",
    "account_and_billing",
    "other",
    null,
  ];
  for (const category of categories) expect(known).toContain(category);
  // The list has scopes beyond the four that the API model lists.
  expect(every.flatMap((g) => g.scopes)).toContain(
    "com.cloudflare.edge.worker.script",
  );
});

test("page and per_page are ignored: the list is the same with them", async () => {
  const answer = await call<{ result: unknown; result_info?: unknown }>(list, {
    path: { account_id: accountId },
    query: { page: 2, per_page: 5 },
  });
  expect(answer.result).toEqual(every);
  expect(answer).not.toHaveProperty("result_info");
});

test("name matches a group's name exactly and with case: Logs Read answers only groups named Logs Read, and logs read, LOGS READ, Logs, and Logs Read with a space before or after answer an empty list", async () => {
  const found = await named("Logs Read");
  expect(found.length).toBeGreaterThan(0);
  expect(byId(found)).toEqual(
    byId(every.filter((g) => g.name === "Logs Read")),
  );
  for (const name of [
    "logs read",
    "LOGS READ",
    "Logs",
    "Logs Rea",
    " Logs Read",
    "Logs Read ",
  ]) {
    expect(await named(name), name).toEqual([]);
  }
});

test("a name that no group has answers an empty list, and an empty name answers every group", async () => {
  expect(await named(`bp-no-group-${randomBytes(4).toString("hex")}`)).toEqual(
    [],
  );
  expect(byId(await named(""))).toEqual(byId(every));
});

test("a name with commas, a colon or a hyphen matches its group", async () => {
  for (const name of [
    "Access: Organizations, Identity Providers, and Groups Read",
    "Workers KV Storage Read",
    "Workers Content Read-Only",
  ]) {
    const expected = every.filter((g) => g.name === name);
    expect(expected.length, name).toBeGreaterThan(0);
    expect(byId(await named(name)), name).toEqual(byId(expected));
  }
});

test("groups that share a name differ by scopes: Logs Read is a group scoped to the account and a group scoped to zones, and every name that two groups share has a different scope for each", async () => {
  const logs = await named("Logs Read");
  expect(logs).toHaveLength(2);
  expect(logs.map((g) => g.scopes).sort()).toEqual([[account], [zone]]);
  expect(logs[0]!.id).not.toBe(logs[1]!.id);

  const byName = new Map<string, ListPermissionGroupsOutput>();
  for (const group of every) {
    byName.set(group.name, [...(byName.get(group.name) ?? []), group]);
  }
  const shared = [...byName.values()].filter((groups) => groups.length > 1);
  expect(shared.length).toBeGreaterThan(0);
  for (const groups of shared) {
    const scopes = groups.map((g) => JSON.stringify([...g.scopes].sort()));
    expect(new Set(scopes).size, groups[0]!.name).toBe(groups.length);
  }
});

test("scope answers the groups whose scopes include it, and with name the groups that match both; a scope that no group has answers an empty list", async () => {
  for (const scope of [zone, "com.cloudflare.edge.r2.bucket"]) {
    const found = await tokens.listPermissionGroups({
      account_id: accountId,
      scope,
    });
    expect(found.length, scope).toBeGreaterThan(0);
    expect(byId(found), scope).toEqual(
      byId(every.filter((g) => g.scopes.includes(scope))),
    );
  }
  // A group with two scopes is listed for each.
  const both = every.find((g) => g.scopes.length > 1);
  expect(both).toBeDefined();
  for (const scope of both!.scopes) {
    const found = await tokens.listPermissionGroups({
      account_id: accountId,
      scope,
    });
    expect(found.map((g) => g.id)).toContain(both!.id);
  }

  const zoneLogs = await tokens.listPermissionGroups({
    account_id: accountId,
    name: "Logs Read",
    scope: zone,
  });
  expect(zoneLogs).toHaveLength(1);
  expect(zoneLogs[0]).toMatchObject({ name: "Logs Read", scopes: [zone] });

  for (const scope of ["com.cloudflare.api", "bogus"]) {
    expect(
      await tokens.listPermissionGroups({ account_id: accountId, scope }),
      scope,
    ).toEqual([]);
  }
});

test("Account API Tokens Write, which a token made through the API can't be given, has is_selectable false", async () => {
  const [group, ...rest] = await named("Account API Tokens Write");
  expect(rest).toEqual([]);
  expect(group).toMatchObject({
    id: "5bc3f8b21c554832afc660159ab75fa4",
    is_selectable: false,
  });
  expect((await named("Account API Tokens Read"))[0]?.is_selectable).toBe(true);
});

test("a valid token on an account id that isn't its account is refused with 403, code 9109, 'Invalid account identifier'", async () => {
  for (const other of ["0".repeat(32), randomBytes(16).toString("hex")]) {
    const error = await failure(
      tokens.listPermissionGroups({ account_id: other, name: "Logs Read" }),
    );
    expectError(error, CloudflarePermissionError, {
      code: "9109",
      status: 403,
      message: "Invalid account identifier",
    });
    expect(errorsOf(error.body)).toEqual([
      { code: 9109, message: "Invalid account identifier" },
    ]);
  }
});

test("an account id that isn't an id gets no route: 404, code 7003", async () => {
  const error = await failure(
    tokens.listPermissionGroups({ account_id: "not-an-account" }),
  );
  expectError(error, CloudflareInvalidInputError, {
    code: "7003",
    status: 404,
    message:
      "Could not route to /client/v4/accounts/not-an-account/tokens/permission_groups, perhaps your object identifier is invalid?",
  });
});

test("a create can grant every group with is_selectable true, and is refused with 400 and code 1001 for each group with is_selectable false", async () => {
  // Creates a token with one policy that allows `ids` on the account, and
  // deletes it at once.
  const grant = async (ids: string[]) => {
    const token = await makeToken("grant", {
      policies: [
        {
          effect: "allow",
          resources: { [accountResource]: "*" },
          permission_groups: ids.map((id) => ({ id })),
        },
      ],
    });
    await tokens.deleteAccountToken({
      account_id: accountId,
      token_id: token.id,
    });
    return token;
  };

  const unselectable = every.filter((g) => !g.is_selectable);
  expect(unselectable.length).toBeGreaterThan(0);
  for (const group of unselectable) {
    const error = await failure(grant([group.id]));
    expect(error.status, group.name).toBe(400);
    expect(errorsOf(error.body), group.name).toEqual([
      { code: 1001, message: expect.any(String) },
    ]);
  }

  // The selectable groups, 50 to a token.
  const selectable = every.filter((g) => g.is_selectable).map((g) => g.id);
  for (let i = 0; i < selectable.length; i += 50) {
    const ids = selectable.slice(i, i + 50);
    const token = await grant(ids);
    expect(
      token.policies[0]!.permission_groups.map((g) => g.id).sort(),
    ).toEqual(ids.sort());
  }
}, 300_000);
