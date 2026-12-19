import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  everyone,
  makeApplication,
  makePolicy,
  refusal,
  track,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

const rules = { decision: "allow" as const, include: everyone };

// An application whose own policy became reusable.
async function convert(label: string) {
  const app = await makeApplication(label);
  const at = { account_id, app_id: app.id };
  const own = await access.createApplicationPolicy({
    ...at,
    name: unique(label),
    precedence: 3,
    ...rules,
  });
  const policy = { ...at, policy_id: own.id };
  const converted = await access.makeApplicationPolicyReusable(policy);
  track.policy(own.id);
  return { app, own, policy, converted };
}

test("make_reusable keeps the id, the link and the precedence, and a second call is refused with 409, code 12132", async () => {
  const { own, policy, converted } = await convert("convert");
  expect(converted).toMatchObject({ id: own.id, reusable: true, app_count: 1 });
  expect(await access.getApplicationPolicy(policy)).toMatchObject({
    id: own.id,
    name: own.name,
    precedence: 3,
    reusable: true,
  });
  const reusable = await access.getPolicy({ account_id, policy_id: own.id });
  expect(reusable).toMatchObject({ reusable: true, app_count: 1, ...rules });
  expect(reusable).not.toHaveProperty("app_id");
  expect(
    await refusal(access.makeApplicationPolicyReusable(policy)),
  ).toMatchObject({
    status: 409,
    code: 12132,
    message: "conflict: policy is already reusable",
  });
});

test("the list has linked reusable policies, and PUT and DELETE refuse them with 400", async () => {
  const linked = await makePolicy("linked");
  const app = await makeApplication("linked", {
    policies: [{ id: linked.id }],
  });
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    const { result } = await route.listPolicies(at);
    expect(result).toMatchObject([
      { id: linked.id, reusable: true, precedence: 1 },
    ]);
    const own = { ...at, policy_id: linked.id };
    const bad = { status: 400, code: 12130 };
    expect(
      await refusal(route.updatePolicy({ ...own, ...rules })),
    ).toMatchObject(bad);
    expect(await refusal(route.removePolicy(own))).toMatchObject(bad);
  }
  expect(
    await access.getPolicy({ account_id, policy_id: linked.id }),
  ).toMatchObject({ app_count: 1 });
});

test("a converted policy stays when the application that made it is deleted", async () => {
  const { app, own } = await convert("stays");
  await access.deleteApplication({ account_id, app_id: app.id });
  expect(
    await access.getPolicy({ account_id, policy_id: own.id }),
  ).toMatchObject({ id: own.id, reusable: true, app_count: 0 });
});

test("make_reusable keeps the optional members and changes updated_at", async () => {
  const app = await makeApplication("optional");
  const at = { account_id, app_id: app.id };
  const optional = {
    require: [{ ip: { ip: "192.0.2.0/24" } }],
    session_duration: "30m",
    purpose_justification_required: true,
    purpose_justification_prompt: "why",
    approval_required: true,
    approval_groups: [
      { approvals_needed: 1, email_addresses: ["a@example.com"] },
    ],
    connection_rules: {
      rdp: { allowed_clipboard_local_to_remote_formats: ["text"] },
    },
  };
  const { precedence: _, ...own } = await access.createApplicationPolicy({
    ...at,
    name: unique("optional"),
    ...rules,
    ...optional,
  });
  expect(own).toMatchObject(optional);
  await sleep(1500);
  await access.makeApplicationPolicyReusable({ ...at, policy_id: own.id });
  track.policy(own.id);
  const policy = await access.getPolicy({ account_id, policy_id: own.id });
  expect(policy).toEqual({
    ...own,
    reusable: true,
    app_count: 1,
    updated_at: expect.any(String),
  });
  expect(policy.updated_at).not.toBe(own.updated_at);
});

test("updated_at of an application's own policy changes with a PUT of the policy, and not when another policy moves or the application changes", async () => {
  const app = await makeApplication("updated");
  const at = { account_id, app_id: app.id };
  const make = () =>
    access.createApplicationPolicy({ ...at, name: "own", ...rules });
  const [first, second] = [await make(), await make()];
  const own = { ...at, policy_id: first.id };
  await sleep(1500);
  await access.updateApplicationPolicy({
    ...at,
    policy_id: second.id,
    precedence: 1,
    ...rules,
  });
  await access.updateApplicationSettings(at);
  expect(await access.getApplicationPolicy(own)).toMatchObject({
    precedence: 2,
    updated_at: first.updated_at,
  });
  await access.updateApplicationPolicy({ ...own, ...rules });
  expect((await access.getApplicationPolicy(own)).updated_at).not.toBe(
    first.updated_at,
  );
});
