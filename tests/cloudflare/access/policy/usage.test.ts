import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  makeApplication,
  makePolicy,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

test("usage and app_count follow the applications that use the policy, with paging over the applications in the order of their names", async () => {
  const policy = await makePolicy("usage");
  const at = { account_id, policy_id: policy.id };
  const count = async () => (await access.getPolicy(at)).app_count;
  const none = await access.getPolicyUsage(at);
  expect(none.result).toEqual({ apps: [], cross_account: [] });
  expect(await count()).toBe(0);

  const name = unique("usage");
  const link = { policies: [{ id: policy.id }] };
  const b = await makeApplication("usage", { name: name + "-b", ...link });
  const a = await makeApplication("usage", { name: name + "-a", ...link });
  const entries = [a, b].map((app) => ({ id: app.id, name: app.name }));
  expect((await access.getPolicyUsage(at)).result).toEqual({
    apps: entries,
    cross_account: [],
  });
  expect(await count()).toBe(2);
  for (const page of [1, 2]) {
    const answer = await access.getPolicyUsage({ ...at, per_page: 1, page });
    expect(answer.result.apps).toMatchObject([entries[page - 1]!]);
    expect(answer.result_info).toMatchObject({
      page,
      per_page: 1,
      count: 1,
      total_count: 2,
    });
  }

  await access.updateApplication({
    account_id,
    app_id: a.id,
    name: a.name,
    type: "self_hosted",
    domain: a.domain,
    policies: [],
  });
  expect(await count()).toBe(1);
  await access.deleteApplication({ account_id, app_id: b.id });
  expect(await count()).toBe(0);
});
