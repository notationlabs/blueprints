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
