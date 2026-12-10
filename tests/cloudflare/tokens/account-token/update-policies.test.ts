import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  CloudflareError,
  CloudflareInvalidInputError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  accountResource,
  deleteTokens,
  failure,
  kvReadGroup,
  kvReadPolicy,
  makeToken,
  settle,
  tokenName,
  tokens,
  track,
} from "./helpers.ts";

afterAll(deleteTokens);

const put = (token_id: string, body: unknown) =>
  call("PUT /accounts/{account_id}/tokens/{token_id}", {
    path: { account_id: accountId, token_id },
    body,
  });

const read = (token_id: string) =>
  tokens.getAccountToken({ account_id: accountId, token_id });

const kvReadGroups = [{ id: kvReadGroup, name: "Workers KV Storage Read" }];

test("a PUT's policy without an id gets a new id, even when it is the same as the token's policy", async () => {
  const created = await makeToken("po-newid");

  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    policies: [kvReadPolicy()],
  });

  expect(updated.policies).toEqual([
    {
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      effect: "allow",
      resources: { [accountResource]: "*" },
      permission_groups: kvReadGroups,
    },
  ]);
  expect(updated.policies[0]!.id).not.toBe(created.policies[0]!.id);
  expect((await read(created.id)).policies).toEqual(updated.policies);
});

test("a PUT's policy with the id of one of the token's policies keeps that id and updates the policy", async () => {
  const created = await makeToken("po-keepid");
  const id = created.policies[0]!.id;

  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    policies: [{ ...kvReadPolicy(), id, effect: "deny" }],
  });

  expect(updated.policies).toEqual([
    {
      id,
      effect: "deny",
      resources: { [accountResource]: "*" },
      permission_groups: kvReadGroups,
    },
  ]);
  expect((await read(created.id)).policies).toEqual(updated.policies);
});

test("a PUT removes the token's policies that it leaves out, and keeps the one it sends by id", async () => {
  const deny = { ...kvReadPolicy(), effect: "deny" as const };
  const created = await makeToken("po-omit", {
    policies: [kvReadPolicy(), deny],
  });
  expect(created.policies).toHaveLength(2);
  const kept = created.policies.find((policy) => policy.effect === "allow")!;

  const updated = await tokens.updateAccountToken({
    account_id: accountId,
    token_id: created.id,
    policies: [{ ...kvReadPolicy(), id: kept.id }],
  });

  expect(updated.policies).toEqual([kept]);
  expect((await read(created.id)).policies).toEqual([kept]);
});

test("a PUT's policy with an id that isn't one of the token's policies fails with 400, code 1001, Policy {id} does not exist", async () => {
  const created = await makeToken("po-badid");
  const other = await makeToken("po-other");
  const entry = {
    kind: "invalid input",
    code: "1001",
    status: 400,
    message: "Policy {policy_id} does not exist",
  };

  for (const id of [
    "ffffffffffffffffffffffffffffffff",
    other.policies[0]!.id,
  ]) {
    const error = await failure(
      put(created.id, { policies: [{ ...kvReadPolicy(), id }] }),
    );
    expectError(error, CloudflareError, entry);
    expect(error.message).toBe(`Policy ${id} does not exist`);
  }
  expect((await read(created.id)).policies).toEqual(created.policies);
  expect((await read(other.id)).policies).toEqual(other.policies);
});

test("a PUT with an empty policies list succeeds and keeps the token's policies", async () => {
  const created = await makeToken("po-empty");

  const { result } = await put(created.id, { policies: [] });

  expect((result as { policies: unknown }).policies).toEqual(created.policies);
  expect((await read(created.id)).policies).toEqual(created.policies);
});

test("a PUT refuses an invalid effect and an unknown permission group with the same errors as a create", async () => {
  const created = await makeToken("po-invalid");
  const badEffect = { ...kvReadPolicy(), effect: "maybe" };
  const unknownGroup = {
    ...kvReadPolicy(),
    permission_groups: [{ id: "00000000000000000000000000000000" }],
  };
  const cases = [
    {
      policy: badEffect,
      entry: {
        kind: "invalid input",
        code: "400",
        status: 400,
        message:
          '- These rules must pass for `{ "effect": "maybe", "permission_groups": { { "id": "' +
          kvReadGroup +
          '" } }, "resources": { "' +
          accountResource +
          '": "*" } }`\n  - effect must be in `{ "allow", "deny" }`',
      },
    },
    {
      policy: unknownGroup,
      entry: {
        kind: "invalid input",
        code: "1001",
        status: 400,
        message:
          'Permission group "00000000000000000000000000000000" not found',
      },
    },
  ];

  for (const { policy, entry } of cases) {
    const onPut = await failure(put(created.id, { policies: [policy] }));
    expectError(onPut, CloudflareError, entry);
    expect(onPut.message).toBe(entry.message);

    const onCreate = await settle(
      tokens.createAccountToken({
        account_id: accountId,
        name: tokenName("po-create"),
        policies: [policy as never],
      }),
    );
    if (onCreate.ok) track(onCreate.body.id);
    expect(onCreate.ok).toBe(false);
    if (!onCreate.ok) {
      expectError(onCreate.error, CloudflareInvalidInputError, entry);
      expect(onCreate.error.body).toEqual(onPut.body);
    }
  }
  expect((await read(created.id)).policies).toEqual(created.policies);
});

test("a PUT with null for name, policies or status fails with 400, code 400, and changes nothing", async () => {
  const { id } = await makeToken("po-null");
  // A read shortly after a create can give a modified_on a second later than
  // the create's, so the token is compared with a read made before the PUTs.
  await sleep(5000);
  const created = await read(id);
  const messages = {
    name: '- These rules must pass for `{ "name": NULL }`\n  - All of the required rules must pass for name\n    - name must be of type string\n    - name must have a length between 1 and 120',
    policies:
      '- These rules must pass for `{ "policies": NULL }`\n  - policies must be of type array',
    status:
      '- All of the required rules must pass for `{ "status": NULL }`\n  - All of the required rules must pass for status\n    - status must be of type string\n    - status must be in `{ "active", "disabled", "expired" }`',
  };

  for (const [member, message] of Object.entries(messages)) {
    const error = await failure(put(created.id, { [member]: null }));
    expectError(error, CloudflareError, { code: "400", status: 400 });
    expect(error.message).toBe(message);
  }
  expect(await read(created.id)).toEqual(created);
});

test("a PUT refuses a policy without effect, resources or permission_groups, or a permission group without an id, as a create does, and changes nothing", async () => {
  const created = await makeToken("po-missing");
  const { effect, resources, permission_groups } = kvReadPolicy();
  const policyId = created.policies[0]!.id;
  const resourcesShown = `{ "${accountResource}": "*" }`;
  const groupsShown = `{ { "id": "${kvReadGroup}" } }`;
  const rules = (shown: string, rule: string) =>
    `- These rules must pass for \`${shown}\`\n  - ${rule}`;
  const cases = [
    {
      policy: { permission_groups, resources },
      code: "400",
      message: rules(
        `{ "permission_groups": ${groupsShown}, "resources": ${resourcesShown} }`,
        "effect must be present",
      ),
    },
    {
      // With the id of the token's policy, which keeps the policy in place,
      // effect is still needed.
      policy: { id: policyId, permission_groups, resources },
      code: "400",
      message: rules(
        `{ "id": "${policyId}", "permission_groups": ${groupsShown}, "resources": ${resourcesShown} }`,
        "effect must be present",
      ),
    },
    {
      policy: { effect, permission_groups },
      code: "400",
      message: rules(
        `{ "effect": "allow", "permission_groups": ${groupsShown} }`,
        "resources must be present",
      ),
    },
    {
      policy: { effect, resources },
      code: "1001",
      message:
        'Should specify either "permissions" or "permission_groups" in a policy',
    },
    {
      policy: { effect, resources, permission_groups: [{}] },
      code: "400",
      message: rules("{ }", "id must be present"),
    },
    {
      policy: {
        effect,
        resources,
        permission_groups: [{ name: "Workers KV Storage Read" }],
      },
      code: "400",
      message: rules(
        '{ "name": "Workers KV Storage Read" }',
        "id must be present",
      ),
    },
  ];

  for (const { policy, code, message } of cases) {
    const error = await failure(
      tokens.updateAccountToken({
        account_id: accountId,
        token_id: created.id,
        policies: [policy],
      } as never),
    );
    expectError(error, CloudflareInvalidInputError, {
      kind: "invalid input",
      code,
      status: 400,
      message,
    });
    expect(error.message).toBe(message);
  }
  expect((await read(created.id)).policies).toEqual(created.policies);
});
