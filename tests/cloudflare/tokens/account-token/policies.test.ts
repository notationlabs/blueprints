import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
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

// Permission groups other than `Workers KV Storage Read`. The first two are
// scoped to accounts, the last two to zones.
const accountSettingsRead = "c1fde68c7bcc44588cbb6ddbc16d6480";
const r2Read = "b4992e1108244f5d8bfbd5744320c2e1";
const zoneRead = "c8fed203ed3043cba015a93ad1616f1f";
const dnsRead = "82e64a83756745bbbb1c9c2701bf816b";

// An id of 32 hex digits that no permission group has.
const unknownId = "0123456789abcdef0123456789abcdef";

const create = (body: Record<string, unknown>) =>
  tokens.createAccountToken({ account_id: accountId, ...body } as never);

// Awaits a create of a token named `name` with `policies` that must fail, and
// checks that the answer has one error.
async function refused(name: string, policies: unknown) {
  const error = await failure(create({ name, policies }));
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

// The KV read policy with the members of `change`.
const policy = (change: Record<string, unknown>) => ({
  ...kvReadPolicy(),
  ...change,
});

// How Cloudflare shows the KV read group's list and the test account's
// resources in a message.
const groupShown = `{ { "id": "${kvReadGroup}" } }`;
const resourcesShown = `{ "${accountResource}": "*" }`;

test("a policy without effect, permission_groups or resources, or with an effect other than allow and deny, or with empty permission_groups or resources, is refused with 400 and code 400 and a message that shows the policy, and creates no token", async () => {
  const names: string[] = [];
  const check = async (
    label: string,
    policies: unknown,
    message: string,
    template: string,
  ) => {
    const name = tokenName(label);
    names.push(name);
    const error = await refused(name, policies);
    expect(error.message).toBe(message);
    expectError(error, CloudflareInvalidInputError, {
      code: "400",
      status: 400,
      message: template,
    });
  };

  await check(
    "no-effect",
    [
      {
        permission_groups: [{ id: kvReadGroup }],
        resources: { [accountResource]: "*" },
      },
    ],
    `- These rules must pass for \`{ "permission_groups": ${groupShown}, "resources": ${resourcesShown} }\`\n  - effect must be present`,
    "- These rules must pass for {policy}\n  - effect must be present",
  );
  await check(
    "bad-effect",
    [policy({ effect: "maybe" })],
    `- These rules must pass for \`{ "effect": "maybe", "permission_groups": ${groupShown}, "resources": ${resourcesShown} }\`\n  - effect must be in \`{ "allow", "deny" }\``,
    '- These rules must pass for {policy}\n  - effect must be in `{ "allow", "deny" }`',
  );
  await check(
    "empty-groups",
    [policy({ permission_groups: [] })],
    `- These rules must pass for \`{ "effect": "allow", "permission_groups": { }, "resources": ${resourcesShown} }\`\n  - permission_groups must have a length greater than or equal to 1`,
    "- These rules must pass for {policy}\n  - permission_groups must have a length greater than or equal to 1",
  );
  await check(
    "no-resources",
    [{ effect: "allow", permission_groups: [{ id: kvReadGroup }] }],
    `- These rules must pass for \`{ "effect": "allow", "permission_groups": ${groupShown} }\`\n  - resources must be present`,
    "- These rules must pass for {policy}\n  - resources must be present",
  );
  await check(
    "empty-resources",
    [policy({ resources: {} })],
    `- These rules must pass for \`{ "effect": "allow", "permission_groups": ${groupShown}, "resources": { } }\`\n  - resources must have a length greater than or equal to 1`,
    "- These rules must pass for {policy}\n  - resources must have a length greater than or equal to 1",
  );

  const listed = await listedNames();
  for (const name of names) expect(listed).not.toContain(name);
});

test("a permission group without an id, or with an id that isn't 32 characters, is refused with 400 and code 400 and a message that shows the group, and creates no token", async () => {
  const nameOnly = tokenName("group-name");
  const named = await refused(nameOnly, [
    policy({ permission_groups: [{ name: "Workers KV Storage Read" }] }),
  ]);
  expect(named.message).toBe(
    '- These rules must pass for `{ "name": "Workers KV Storage Read" }`\n  - id must be present',
  );
  expectError(named, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message: "- These rules must pass for {group}\n  - id must be present",
  });

  const shortId = tokenName("group-short");
  const short = await refused(shortId, [
    policy({ permission_groups: [{ id: "xyz" }] }),
  ]);
  expect(short.message).toBe(
    '- These rules must pass for `{ "id": "xyz" }`\n  - id must have a length of 32',
  );
  expectError(short, CloudflareInvalidInputError, {
    code: "400",
    status: 400,
    message:
      "- These rules must pass for {group}\n  - id must have a length of 32",
  });

  const listed = await listedNames();
  expect(listed).not.toContain(nameOnly);
  expect(listed).not.toContain(shortId);
});

test("a policy without permission_groups, or with a permission group that doesn't exist, is refused with 400 and code 1001, and creates no token", async () => {
  const noGroups = tokenName("no-groups");
  const missing = await refused(noGroups, [
    { effect: "allow", resources: { [accountResource]: "*" } },
  ]);
  expectError(missing, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message:
      'Should specify either "permissions" or "permission_groups" in a policy',
  });

  const unknownGroup = tokenName("unknown-group");
  const unknown = await refused(unknownGroup, [
    policy({ permission_groups: [{ id: unknownId }] }),
  ]);
  expect(unknown.message).toBe(`Permission group "${unknownId}" not found`);
  expectError(unknown, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message: 'Permission group "{id}" not found',
  });

  const listed = await listedNames();
  expect(listed).not.toContain(noGroups);
  expect(listed).not.toContain(unknownGroup);
});

test("a resource key that isn't a resource name, a value other than * or an object, a zone that doesn't exist, another account, or the zones of an account not nested under it, are refused with 400 and code 1001, and create no token", async () => {
  const names: string[] = [];
  const check = async (
    label: string,
    resources: unknown,
    message: string,
    template: string,
  ) => {
    const name = tokenName(label);
    names.push(name);
    const error = await refused(name, [policy({ resources })]);
    expect(error.message).toBe(message);
    expectError(error, CloudflareInvalidInputError, {
      code: "1001",
      status: 400,
      message: template,
    });
  };

  await check(
    "bad-key",
    { "not.a.resource": "*" },
    '"not.a.resource" is not a valid resource name',
    '"{key}" is not a valid resource name',
  );
  await check(
    "bad-value",
    { [accountResource]: "read" },
    '"read" is not a valid match-all object expression',
    '"{value}" is not a valid match-all object expression',
  );
  await check(
    "bad-nested-value",
    { [accountResource]: { "com.cloudflare.api.account.zone.*": "read" } },
    '"read" is not a valid match-all object expression',
    '"{value}" is not a valid match-all object expression',
  );
  await check(
    "number-value",
    { [accountResource]: 1 },
    '"1" is not a valid match-all object expression',
    '"{value}" is not a valid match-all object expression',
  );
  await check(
    "number-nested-value",
    { [accountResource]: { "com.cloudflare.api.account.zone.*": 1 } },
    '"1" is not a valid match-all object expression',
    '"{value}" is not a valid match-all object expression',
  );
  await check(
    "unknown-zone",
    { [`com.cloudflare.api.account.zone.${unknownId}`]: "*" },
    `Resource "com.cloudflare.api.account.zone.${unknownId}" not found`,
    'Resource "{key}" not found',
  );
  await check(
    "other-account",
    { [`com.cloudflare.api.account.${unknownId}`]: "*" },
    "Account tag in access policy must match tag in request uri",
    "Account tag in access policy must match tag in request uri",
  );
  await check(
    "all-zones",
    { "com.cloudflare.api.account.zone.*": "*" },
    "Must specify a zone for account owned tokens, or nest zone under specific account resource",
    "Must specify a zone for account owned tokens, or nest zone under specific account resource",
  );

  const listed = await listedNames();
  for (const name of names) expect(listed).not.toContain(name);
});

test("a map nested in the map under the account's zones is refused with 400 and code 1001, and creates no token", async () => {
  const name = tokenName("third-level");
  const error = await refused(name, [
    policy({
      resources: {
        [accountResource]: {
          "com.cloudflare.api.account.zone.*": {
            "com.cloudflare.api.account.zone.*": "*",
          },
        },
      },
    }),
  ]);
  expectError(error, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message:
      'Partial wildcard scope can only be followed by a match-all object expression (i.e. "*")',
  });
  expect(await listedNames()).not.toContain(name);
});

test("an empty map as a resource's value fails with 500, code 500, 'unhandled server error', and creates no token", async () => {
  const name = tokenName("empty-nested");
  const error = await refused(name, [
    policy({ resources: { [accountResource]: {} } }),
  ]);
  expectError(error, CloudflareError, {
    code: "500",
    status: 500,
    message: "unhandled server error",
  });
  expect(await listedNames()).not.toContain(name);
});

test("a policy with an id is refused with 400 and code 1001, and creates no token", async () => {
  const name = tokenName("policy-id");
  const error = await refused(name, [policy({ id: unknownId })]);
  expectError(error, CloudflareInvalidInputError, {
    code: "1001",
    status: 400,
    message: "Reusing existing policies is not supported by token creation",
  });
  expect(await listedNames()).not.toContain(name);
});

test("an empty list of policies is accepted, and the token is returned with no policies", async () => {
  const created = await makeToken("no-policies", { policies: [] });
  expect(created.policies).toEqual([]);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.policies).toEqual([]);
});

test("the zones of the account nested under the account's resource are accepted, and returned as sent", async () => {
  const resources = {
    [accountResource]: { "com.cloudflare.api.account.zone.*": "*" },
  };
  const created = await makeToken("nested", {
    policies: [policy({ resources })],
  });
  expect(created.policies![0]!.resources).toEqual(resources);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.policies![0]!.resources).toEqual(resources);
});

test("a permission group scoped to zones is accepted on the account's resource", async () => {
  const created = await makeToken("zone-group", {
    policies: [policy({ permission_groups: [{ id: zoneRead }] }) as never],
  });
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.policies).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      effect: "allow",
      resources: { [accountResource]: "*" },
      permission_groups: [{ id: zoneRead, name: "Zone Read" }],
    },
  ]);
});

test("a permission group listed twice in a policy is kept once", async () => {
  const created = await makeToken("dupe-group", {
    policies: [
      policy({
        permission_groups: [{ id: kvReadGroup }, { id: kvReadGroup }],
      }) as never,
    ],
  });
  const groups = [{ id: kvReadGroup, name: "Workers KV Storage Read" }];
  expect(created.policies![0]!.permission_groups).toEqual(groups);

  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.policies![0]!.permission_groups).toEqual(groups);
});

test("the POST returns policies in the order sent, and GET and the list return them in reverse order; each policy's permission groups come back in one order whatever order they were sent in", async () => {
  const zones = {
    [accountResource]: { "com.cloudflare.api.account.zone.*": "*" },
  };
  // The same three account groups in three orders, and two zone groups.
  const sent = [
    policy({
      effect: "deny",
      permission_groups: [
        { id: accountSettingsRead },
        { id: kvReadGroup },
        { id: r2Read },
      ],
    }),
    policy({
      permission_groups: [
        { id: kvReadGroup },
        { id: r2Read },
        { id: accountSettingsRead },
      ],
    }),
    policy({
      permission_groups: [{ id: dnsRead }, { id: zoneRead }],
      resources: zones,
    }),
    policy({
      effect: "deny",
      permission_groups: [
        { id: r2Read },
        { id: accountSettingsRead },
        { id: kvReadGroup },
      ],
    }),
  ];
  const created = await makeToken("order", { policies: sent as never });

  const accountGroups = [
    { id: r2Read, name: "Workers R2 Storage Read" },
    { id: kvReadGroup, name: "Workers KV Storage Read" },
    { id: accountSettingsRead, name: "Account Settings Read" },
  ];
  const id = expect.stringMatching(/^[0-9a-f]{32}$/);
  const account = { [accountResource]: "*" };
  expect(created.policies).toEqual([
    {
      id,
      effect: "deny",
      resources: account,
      permission_groups: accountGroups,
    },
    {
      id,
      effect: "allow",
      resources: account,
      permission_groups: accountGroups,
    },
    {
      id,
      effect: "allow",
      resources: zones,
      permission_groups: [
        { id: zoneRead, name: "Zone Read" },
        { id: dnsRead, name: "DNS Read" },
      ],
    },
    {
      id,
      effect: "deny",
      resources: account,
      permission_groups: accountGroups,
    },
  ]);

  const reversed = [...created.policies!].reverse();
  const read = await tokens.getAccountToken({
    account_id: accountId,
    token_id: created.id,
  });
  expect(read.policies).toEqual(reversed);

  for (let page = 1; ; page++) {
    const { result, result_info } = await tokens.listAccountTokens({
      account_id: accountId,
      page,
      per_page: 50,
    });
    const item = result.find((token) => token.id === created.id);
    if (item) {
      expect(item.policies).toEqual(reversed);
      return;
    }
    if (page >= result_info.total_pages) break;
  }
  throw new Error("the token isn't listed");
});
