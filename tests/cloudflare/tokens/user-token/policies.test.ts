import { afterAll, beforeAll, expect, test } from "vitest";
import { Tokens } from "../../../../blueprints/cloudflare/tokens.ts";
import {
  accountId,
  accountResource,
  create,
  deleteTokens,
  hour,
  invalid,
  kvListStatus,
  kvReadGroup,
  kvReadPolicy,
  listAll,
  makeToken,
  pollUntil,
  raw,
  read,
  refusal,
  refusedPut,
  settle,
  time,
  tokenName,
  tokens,
  unknownId,
  update,
  zoneReadGroup,
} from "./helpers.ts";

afterAll(deleteTokens);

const zone_id = process.env.CLOUDFLARE_TEST_ZONE_ID!;
const zones = "com.cloudflare.api.account.zone";
const zonePolicy = (resources: Record<string, unknown>) => ({
  effect: "allow" as const,
  permission_groups: [{ id: zoneReadGroup }],
  resources,
});
const groupNamed = async (name: string) =>
  (await tokens.listUserPermissionGroups({ name }))[0]!;

// The resource of the user whom the tests' own token belongs to.
let userResource: string;
beforeAll(async () => {
  const { id } = await tokens.verifyUserToken({});
  const { policies } = await read(id);
  userResource = policies
    .flatMap((p) => Object.keys(p.resources ?? {}))
    .find((key) => /^com\.cloudflare\.api\.user\.[0-9a-f]{32}$/.test(key))!;
  expect(typeof userResource).toBe("string");
});

const createWith = (policies: unknown) =>
  raw(create, { name: tokenName("refused"), expires_on: time(hour), policies });

test("the POST and the PUT refuse a policy that breaks a rule of its members with 400, code 400, and change nothing", async () => {
  const good = kvReadPolicy();
  const without = (member: keyof typeof good) => {
    const { [member]: _, ...rest } = good;
    return [rest];
  };
  const before = await makeToken("rules");
  const count = (await listAll()).length;
  const stored = await read(before.id);
  for (const [policies, rule] of [
    ["x", "policies must be"],
    [without("effect"), "effect must be present"],
    [without("resources"), "resources must be present"],
    [[{ ...good, effect: "x" }], "effect must be in"],
    [[{ ...good, permission_groups: [] }], "permission_groups must have"],
    [[{ ...good, resources: {} }], "resources must have"],
    [[{ ...good, permission_groups: [{ id: "x" }] }], "id must have"],
  ] as const) {
    for (const send of [
      () => refusal(createWith(policies)),
      () => refusedPut(before.id, { policies }),
    ]) {
      const error = await send();
      expect(error).toMatchObject({ status: 400, code: "400" });
      expect(error.message).toContain(`  - ${rule}`);
    }
  }
  for (const error of [
    await refusal(createWith(undefined)),
    await refusedPut(before.id, { policies: null }),
  ]) {
    expect(error).toMatchObject({ status: 400, code: "400" });
  }
  expect(await listAll()).toHaveLength(count);
  expect(await read(before.id)).toEqual(stored);
});

test("the POST and the PUT refuse a policy without permission_groups or with a group that doesn't exist, the POST any policy id and the PUT the id of a policy of another token, with 400, code 1001", async () => {
  const good = kvReadPolicy();
  const { id } = await makeToken("ids");
  const other = (await makeToken("other")).policies[0]!.id;
  const stored = await read(id);
  const group = [{ ...good, permission_groups: [{ id: unknownId }] }];
  const noGroup = invalid(`Permission group "${unknownId}" not found`);
  expect(await refusal(createWith(group))).toEqual(noGroup);
  expect(await refusedPut(id, { policies: group })).toEqual(noGroup);
  const { permission_groups: _, ...noGroups } = good;
  const missing = invalid(
    'Should specify either "permissions" or "permission_groups" in a policy',
  );
  expect(await refusal(createWith([noGroups]))).toEqual(missing);
  expect(await refusedPut(id, { policies: [noGroups] })).toEqual(missing);
  const withId = [{ ...good, id: other }];
  expect(await refusal(createWith(withId))).toEqual(
    invalid("Reusing existing policies is not supported by token creation"),
  );
  expect(await refusedPut(id, { policies: withId })).toEqual(
    invalid(`Policy ${other} does not exist`),
  );
  expect(await read(id)).toEqual(stored);
});

test("a policy can name one account, every account, one zone, every zone, or the zones of one account, and is returned as sent", async () => {
  const account = (resources: Record<string, unknown>) => ({
    ...kvReadPolicy(),
    resources,
  });
  for (const policy of [
    account({ [accountResource]: "*" }),
    account({ "com.cloudflare.api.account.*": "*" }),
    zonePolicy({ [`${zones}.${zone_id}`]: "*" }),
    zonePolicy({ [`${zones}.*`]: "*" }),
    zonePolicy({ [accountResource]: { [`${zones}.*`]: "*" } }),
    zonePolicy({ [accountResource]: "*" }),
    { ...account({ [accountResource]: "*" }), effect: "deny" as const },
  ]) {
    const { id, policies } = await makeToken("resource", {
      policies: [policy],
    });
    expect(policies).toMatchObject([policy]);
    expect((await read(id)).policies).toEqual(policies);
  }
});

test("an account that isn't the user's, a zone that doesn't exist, a key that isn't a resource name, and a value other than * or a map with entries are refused by the POST and the PUT with 400, code 1001, and change nothing", async () => {
  const { id } = await makeToken("resources");
  const stored = await read(id);
  const count = (await listAll()).length;
  const account = "com.cloudflare.api.account";
  for (const [resources, message] of [
    [{ [`${account}.${unknownId}`]: "*" }, `Account "${unknownId}" not found`],
    [
      { [`${zones}.${unknownId}`]: "*" },
      `Resource "${zones}.${unknownId}" not found`,
    ],
    [{ odd: "*" }, '"odd" is not a valid resource name'],
    [
      { [accountResource]: "read" },
      '"read" is not a valid match-all object expression',
    ],
    [
      { [accountResource]: { [`${zones}.*`]: { x: "*" } } },
      'Partial wildcard scope can only be followed by a match-all object expression (i.e. "*")',
    ],
  ] as const) {
    const policies = [zonePolicy(resources)];
    expect(await refusal(createWith(policies))).toEqual(invalid(message));
    expect(await refusedPut(id, { policies })).toEqual(invalid(message));
  }
  expect(await listAll()).toHaveLength(count);
  expect(await read(id)).toEqual(stored);
});

test("a permission group scoped to the user is granted on the user's own resource, and another user, every user, or a group scoped to accounts on the user is refused with 400, code 1001", async () => {
  const group = await groupNamed("API Tokens Read");
  expect(group.scopes).toEqual(["com.cloudflare.api.user"]);
  const policy = (resource: string, id = group.id) => ({
    effect: "allow" as const,
    permission_groups: [{ id }],
    resources: { [resource]: "*" },
  });
  const { policies } = await makeToken("user", {
    policies: [policy(userResource)],
  });
  expect(policies[0]!.resources).toEqual({ [userResource]: "*" });
  const user = "com.cloudflare.api.user";
  for (const [refused, message] of [
    [
      policy(`${user}.${unknownId}`),
      `Don't have access to "${user}.${unknownId}"`,
    ],
    [policy(`${user}.*`), "Access can only be scoped to a specific user"],
    [
      policy(userResource, kvReadGroup),
      'Failed common permission check against resources. (Permission group: "Workers KV Storage Read")',
    ],
  ] as const) {
    expect(await refusal(createWith([refused]))).toEqual(invalid(message));
  }
});

test("a token can't create a token with API Tokens Write: 400, code 1001, though the list of groups gives is_selectable true", async () => {
  const group = await groupNamed("API Tokens Write");
  expect(group.is_selectable).toBe(true);
  expect(
    await refusal(
      raw(create, {
        name: tokenName("sub"),
        expires_on: time(600_000),
        // A value that no address can use, in case the create succeeds.
        condition: { request_ip: { in: ["192.0.2.1/32"] } },
        policies: [
          {
            effect: "allow",
            permission_groups: [{ id: group.id }],
            resources: { [userResource]: "*" },
          },
        ],
      }),
    ),
  ).toEqual(
    invalid(
      "sub-token is not allowed to have permissions to manage other tokens",
    ),
  );
});

test("a create with an empty list makes a token without policies, and a PUT with one keeps the policies", async () => {
  const empty = await makeToken("empty", { policies: [] });
  expect(empty.policies).toEqual([]);
  const { id, policies } = await makeToken("kept");
  expect(
    (await tokens.updateUserToken({ token_id: id, policies: [] })).policies,
  ).toEqual(policies);
  expect((await read(id)).policies).toEqual(policies);
});

test("the POST returns the policies in the order sent, and the GET and the list in reverse order, and a permission group sent twice is kept once", async () => {
  const twice = {
    ...kvReadPolicy(),
    permission_groups: [{ id: kvReadGroup }, { id: kvReadGroup }],
  };
  const sent = [twice, zonePolicy({ [accountResource]: "*" })];
  const { id, policies } = await makeToken("order", { policies: sent });
  expect(
    policies.map((p) => p.permission_groups!.map((group) => group.id)),
  ).toEqual([[kvReadGroup], [zoneReadGroup]]);
  const reversed = [...policies].reverse();
  expect((await read(id)).policies).toEqual(reversed);
  const listed = (await listAll()).find((token) => token.id === id)!;
  expect(listed.policies).toEqual(reversed);
});

test("a PUT's policies replace those of the token: one with the id of a policy changes it, one without an id is new, and one left out is removed", async () => {
  const deny = zonePolicy({ [accountResource]: "*" });
  const { id, policies } = await makeToken("replace", {
    policies: [kvReadPolicy(), deny],
  });
  const put = async (next: unknown[]) =>
    (await raw(update, { policies: next }, id)).policies as typeof policies;
  const changed = await put([
    { ...kvReadPolicy(), id: policies[0]!.id, effect: "deny" },
  ]);
  expect(changed).toMatchObject([{ id: policies[0]!.id, effect: "deny" }]);
  expect((await read(id)).policies).toEqual(changed);
  const [again] = await put([{ ...kvReadPolicy(), effect: "deny" }]);
  expect(again!.id).not.toBe(policies[0]!.id);
  expect((await read(id)).policies).toEqual([again]);
});

test("a PUT whose policy has an empty map as a resource's value is refused with 400, code 1001, and still applies its other members, and keeps the policies", async () => {
  const { id } = await makeToken("partial");
  const before = await read(id);
  const name = tokenName("applied");
  const policies = [zonePolicy({ [accountResource]: {} })];
  const empty = invalid("Empty or missing scopes for new subject group");
  const count = (await listAll()).length;
  expect(await refusal(createWith(policies))).toEqual(empty);
  expect(await listAll()).toHaveLength(count);
  expect(await refusal(raw(update, { name, policies }, id))).toEqual(empty);
  const after = await read(id);
  expect(after).toEqual({
    ...before,
    name,
    modified_on: after.modified_on,
  });
});

test("a deny policy wins over an allow policy for the same permission and resource, and the denied call is refused with 401, code 10000, while the token is active", async () => {
  const allow = kvReadPolicy();
  const control = await makeToken("allow");
  const { id, value } = await makeToken("deny", {
    policies: [allow, { ...allow, effect: "deny" }],
  });
  const holder = new Tokens({ token: value });
  await pollUntil(async () => (await settle(holder.verifyUserToken({}))).ok);
  await pollUntil(async () => (await kvListStatus(control.value)) === 200);
  expect(await holder.verifyUserToken({})).toMatchObject({
    id,
    status: "active",
  });
  expect(await kvListStatus(value)).toBe(401);
  // Without the deny policy, the same value is accepted.
  await tokens.updateUserToken({ token_id: id, policies: [allow] });
  await pollUntil(async () => (await kvListStatus(value)) === 200);
});
