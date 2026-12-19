import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  invalid,
  makeApplication,
  makePolicy,
  refusal,
} from "../helpers.ts";

afterAll(cleanUp);

type Policies = NonNullable<
  Parameters<typeof access.updateApplication>[0]["policies"]
>;

async function fixture(label: string) {
  const app = await makeApplication(label);
  const at = { account_id, app_id: app.id };
  return {
    app,
    at,
    // PUTs the application with these policies.
    put: async (policies?: (Policies[number] | string)[]) =>
      (
        await access.updateApplication({
          ...at,
          name: app.name,
          type: "self_hosted",
          domain: app.domain,
          ...(policies && { policies: policies as Policies }),
        })
      ).policies!,
    own: (name: string) =>
      access.createApplicationPolicy({
        ...at,
        name,
        decision: "allow",
        include: everyone,
      }),
    current: async () => (await access.getApplication(at)).policies!,
  };
}

const inline = (name: string) => ({
  name,
  decision: "allow" as const,
  include: everyone,
});
const order = (policies: Policies) => policies.map((p) => [p.id, p.precedence]);
const missing = { status: 404, code: 12135 };

test("a PUT without policies keeps the policies and their order, and one with an empty list removes them", async () => {
  const { put, own } = await fixture("keep");
  const [a, b] = [await makePolicy("keep"), await makePolicy("keep")];
  const mine = await own("own");
  const before = await put([
    { id: b.id, precedence: 4 },
    { id: mine.id, precedence: 7 },
    { id: a.id, precedence: 9 },
  ]);
  expect(order(before)).toEqual([
    [b.id, 4],
    [mine.id, 7],
    [a.id, 9],
  ]);
  expect(await put()).toEqual(before);
  expect(await put([])).toEqual([]);
  expect(
    await refusal(access.getPolicy({ account_id, policy_id: mine.id })),
  ).toMatchObject(missing);
});

test("a PUT with a list of policies deletes the application's own policies that the list leaves out, and unlinks the reusable ones", async () => {
  const { put, own } = await fixture("drop");
  const [a, b] = [await makePolicy("drop"), await makePolicy("drop")];
  const [kept, dropped] = [await own("kept"), await own("dropped")];
  await put([{ id: a.id }, { id: b.id }, { id: kept.id }, { id: dropped.id }]);
  // A list can have both kinds, and an inline policy.
  const policies = await put([{ id: kept.id }, { id: a.id }, inline("new")]);
  expect(policies.map((p) => [p.id, p.name])).toEqual([
    [kept.id, "kept"],
    [a.id, a.name],
    [expect.any(String), "new"],
  ]);
  const count = async (policy_id: string) =>
    (await access.getPolicy({ account_id, policy_id })).app_count;
  expect([await count(a.id), await count(b.id)]).toEqual([1, 0]);
  expect(
    await refusal(access.getPolicy({ account_id, policy_id: dropped.id })),
  ).toMatchObject(missing);
});

test("an inline policy with the id of one of the application's own policies changes that policy, and one without an id is made again by every PUT", async () => {
  const { put, own } = await fixture("inline");
  const mine = await own("before");
  const [changed] = await put([
    { ...inline("after"), id: mine.id, decision: "deny" },
  ]);
  expect(changed).toMatchObject({
    id: mine.id,
    name: "after",
    decision: "deny",
    created_at: mine.created_at,
  });
  const [first] = await put([inline("same")]);
  const [second] = await put([inline("same")]);
  expect(new Set([mine.id, first!.id, second!.id]).size).toBe(3);
  for (const policy_id of [mine.id, first!.id!]) {
    expect(
      await refusal(access.getPolicy({ account_id, policy_id })),
    ).toMatchObject(missing);
  }
});

test("a PUT with the id of an application's own policy replaces the policy, so the optional members that the entry omits are removed, and an entry with only the id keeps them", async () => {
  const { put } = await fixture("optional");
  const optional = {
    session_duration: "30m",
    purpose_justification_required: true,
    purpose_justification_prompt: "why",
    approval_required: true,
    approval_groups: [
      { approvals_needed: 1, email_addresses: ["a@example.com"] },
    ],
  };
  const [created] = await put([{ ...inline("own"), ...optional }]);
  expect(created).toMatchObject(optional);
  const { id } = created!;
  const changed = { ...inline("own"), id, ...optional, session_duration: "1h" };
  expect(await put([changed])).toMatchObject([changed]);
  expect(await put([{ id }])).toMatchObject([changed]);
  const [bare] = await put([{ ...inline("own"), id }]);
  expect(bare!.id).toBe(id);
  for (const member of Object.keys(optional)) {
    expect(bare).not.toHaveProperty(member);
  }
});

test("the other members of an entry with the id of a reusable policy are ignored", async () => {
  const { put } = await fixture("ignored");
  const policy = await makePolicy("ignored");
  const [entry] = await put([
    { id: policy.id, name: "changed", decision: "deny", include: everyone },
  ]);
  expect(entry).toMatchObject({ name: policy.name, decision: "allow" });
  expect(
    await access.getPolicy({ account_id, policy_id: policy.id }),
  ).toMatchObject({ name: policy.name, decision: "allow" });
});

test("an inline policy with isolation, a second factor or another account is refused when the account has none", async () => {
  const { put, current } = await fixture("feature");
  for (const [member, message] of [
    [
      { isolation_required: true },
      "missing required permission to enable isolation_required",
    ],
    [
      { mfa_config: { mfa_disabled: true } },
      "organization must have at least one allowed authenticator configured when apps or policies have mfa_config",
    ],
    [
      { policy_resolution_account_id: account_id },
      "policy_resolution_account_id must reference a trusted account",
    ],
  ] as const) {
    expect(
      await refusal(put([{ ...inline("own"), ...member }] as never)),
    ).toEqual(invalid(message));
  }
  expect(await current()).toEqual([]);
});

test("policies without a precedence follow the order of the list, and a precedence that is sent is kept", async () => {
  const { put } = await fixture("order");
  const [a, b] = [await makePolicy("order"), await makePolicy("order")];
  expect(order(await put([b.id, a.id]))).toEqual([
    [b.id, 1],
    [a.id, 2],
  ]);
  expect(order(await put([{ id: a.id, precedence: 5 }, { id: b.id }]))).toEqual(
    [
      [a.id, 5],
      [b.id, 6],
    ],
  );
  // The answer is in the order of precedence.
  expect(
    order(
      await put([
        { id: a.id, precedence: 2 },
        { id: b.id, precedence: 1 },
      ]),
    ),
  ).toEqual([
    [b.id, 1],
    [a.id, 2],
  ]);
});

test("a policy listed twice, a precedence used twice and another application's own policy are refused, and the policies stay as they were", async () => {
  const { put, current } = await fixture("refused");
  const other = await fixture("other");
  const [a, b] = [await makePolicy("refused"), await makePolicy("refused")];
  const foreign = await other.own("foreign");
  const before = await put([{ id: a.id }, inline("own")]);
  for (const [policies, message] of [
    [[{ id: a.id }, { id: a.id }], `duplicate policy UID ${a.id}`],
    [
      [
        { id: a.id, precedence: 2 },
        { id: b.id, precedence: 2 },
      ],
      "policy precedences must be unique",
    ],
    [[{ id: foreign.id }], `policy ${foreign.id} not found`],
  ] as const) {
    expect(await refusal(put([...policies]))).toEqual(invalid(message));
    expect(await current()).toEqual(before);
  }
});

test("a reusable policy has its own precedence in each application", async () => {
  const [one, two] = [await fixture("one"), await fixture("two")];
  const shared = await makePolicy("shared");
  await one.put([{ id: shared.id, precedence: 3 }]);
  await two.put([{ id: shared.id, precedence: 8 }]);
  await two.put([{ id: shared.id, precedence: 9 }]);
  expect(order(await one.current())).toEqual([[shared.id, 3]]);
  expect(order(await two.current())).toEqual([[shared.id, 9]]);
});
