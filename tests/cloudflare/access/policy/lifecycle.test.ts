import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  invalid,
  makeApplication,
  makePolicy,
  nobody,
  refusal,
  unique,
  withStatus,
} from "../helpers.ts";

afterAll(cleanUp);

const missing = {
  status: 404,
  code: 12135,
  message: "not_found",
  chain: [],
};

test("a create returns the assigned id and uid, and the GET and the list return the same policy", async () => {
  const name = unique("create");
  const created = await makePolicy("create", { name });
  expect(created).toEqual({
    id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    uid: created.id,
    name,
    decision: "allow",
    include: everyone,
    exclude: [],
    require: [],
    reusable: true,
    app_count: 0,
    created_at: expect.any(String),
    updated_at: created.created_at,
  });
  const at = { account_id, policy_id: created.id };
  expect(await access.getPolicy(at)).toEqual(created);
  const { result } = await access.listPolicies({ account_id, per_page: 1000 });
  expect(result.find((p) => p.id === created.id)).toEqual(created);
});

test("a PUT replaces the policy: the members that it omits are removed, and the id and created_at stay", async () => {
  const rule = [{ ip: { ip: "192.0.2.0/24" } }];
  const before = await makePolicy("put", {
    exclude: rule,
    require: rule,
    session_duration: "1h",
    purpose_justification_required: true,
    purpose_justification_prompt: "why",
    approval_required: true,
    approval_groups: [
      { approvals_needed: 1, email_addresses: ["a@example.com"] },
    ],
    connection_rules: { ssh: { usernames: ["root"] } },
  });
  const at = { account_id, policy_id: before.id };
  const updated = await access.updatePolicy({
    ...at,
    decision: "deny",
    include: rule,
  });
  expect(updated).toEqual({
    id: before.id,
    uid: before.id,
    decision: "deny",
    include: rule,
    exclude: [],
    require: [],
    reusable: true,
    app_count: 0,
    created_at: before.created_at,
    updated_at: expect.any(String),
  });
  expect(await access.getPolicy(at)).toEqual(updated);
});

test("a PUT without a decision or include is refused and changes nothing", async () => {
  const before = await makePolicy("required");
  const at = { account_id, policy_id: before.id, name: "changed" };
  expect(
    await refusal(access.updatePolicy({ ...at, include: everyone } as never)),
  ).toEqual(invalid("unrecognized policy decision"));
  expect(
    await refusal(access.updatePolicy({ ...at, decision: "deny" } as never)),
  ).toEqual(invalid("include field should not be empty"));
  expect(await access.getPolicy(at)).toEqual(before);
});

test("the calls on a policy that does not exist fail with 404, code 12135", async () => {
  const at = { account_id, policy_id: nobody };
  for (const send of [
    () => access.getPolicy(at),
    () => access.updatePolicy({ ...at, decision: "deny", include: everyone }),
    () => access.deletePolicy(at),
    () => access.getPolicyUsage(at),
  ]) {
    expect(await refusal(send())).toEqual(missing);
  }
});

test("a policy that an application uses can't be deleted: 409, code 12132, until the application is gone", async () => {
  const policy = await makePolicy("used");
  const app = await makeApplication("used", { policies: [{ id: policy.id }] });
  const at = { account_id, policy_id: policy.id };
  expect(await refusal(access.deletePolicy(at))).toMatchObject({
    status: 409,
    code: 12132,
    message: "conflict: policy is being used by at least one app",
  });
  expect(await access.getPolicy(at)).toMatchObject({ app_count: 1 });
  await access.deleteApplication({ account_id, app_id: app.id });
  expect(await access.deletePolicy(at)).toEqual({ id: policy.id });
});

test("a DELETE answers 202 with the id", async () => {
  const { id } = await makePolicy("delete");
  const at = { account_id, policy_id: id };
  expect(await withStatus(() => access.deletePolicy(at))).toEqual({
    status: 202,
    result: { id },
  });
  expect(await refusal(access.getPolicy(at))).toEqual(missing);
  const { result } = await access.listPolicies({ account_id, per_page: 1000 });
  expect(result.map((p) => p.id)).not.toContain(id);
});

test("two policies can have the same name", async () => {
  const name = unique("same");
  const [a, b] = [
    await makePolicy("same", { name }),
    await makePolicy("same", { name }),
  ];
  expect(a.id).not.toBe(b.id);
  expect(b.name).toBe(a.name);
});

test("GET returns an application's own policy with its app_id, and PUT and DELETE refuse it", async () => {
  const app = await makeApplication("own");
  const own = await access.createApplicationPolicy({
    account_id,
    app_id: app.id,
    name: "own",
    decision: "allow",
    include: everyone,
  });
  const at = { account_id, policy_id: own.id };
  const read = await access.getPolicy(at);
  expect(read).toMatchObject({ id: own.id, app_id: app.id, reusable: false });
  expect(
    await refusal(
      access.updatePolicy({ ...at, decision: "deny", include: everyone }),
    ),
  ).toEqual(missing);
  expect(await refusal(access.deletePolicy(at))).toMatchObject({
    status: 400,
    code: 12130,
  });
  expect(await refusal(access.getPolicyUsage(at))).toEqual(missing);
  expect(await access.getPolicy(at)).toEqual(read);
});

test("updated_at of a policy changes with a PUT, and not when an application links it or changes", async () => {
  const policy = await makePolicy("updated");
  const at = { account_id, policy_id: policy.id };
  const app = await makeApplication("updated", {
    policies: [{ id: policy.id }],
  });
  await sleep(1500);
  await access.updateApplicationSettings({ account_id, app_id: app.id });
  expect((await access.getPolicy(at)).updated_at).toBe(policy.updated_at);
  await access.updatePolicy({ ...at, decision: "allow", include: everyone });
  expect((await access.getPolicy(at)).updated_at).not.toBe(policy.updated_at);
});
