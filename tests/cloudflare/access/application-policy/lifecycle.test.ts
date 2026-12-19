import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  everyone,
  invalid,
  makeApplication,
  nobody,
  refusal,
  withStatus,
} from "../helpers.ts";

afterAll(cleanUp);

const rules = { decision: "allow" as const, include: everyone };
const full = {
  exclude: [{ ip: { ip: "192.0.2.0/24" } }],
  require: [{ geo: { country_code: "GB" } }],
  session_duration: "1h",
  purpose_justification_required: true,
  purpose_justification_prompt: "why",
  approval_required: true,
  approval_groups: [
    { approvals_needed: 1, email_addresses: ["a@example.com"] },
  ],
  connection_rules: {
    ssh: {
      usernames: ["root"],
      allow_email_alias: true,
      capabilities: {
        shell: true,
        exec: false,
        sftp: true,
        local_port_forwarding: false,
      },
    },
    rdp: {
      allowed_clipboard_local_to_remote_formats: ["text"],
      allowed_clipboard_remote_to_local_formats: ["text"],
    },
  },
};

test("a create returns the assigned id and the next precedence, and the GET and the list return the same policy, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const at = { ...route.scope, app_id: app.id };
    for (const precedence of [1, 2]) {
      const created = await route.createPolicy({
        ...at,
        name: "own",
        ...rules,
      });
      expect(created).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        uid: created.id,
        name: "own",
        ...rules,
        exclude: [],
        require: [],
        precedence,
        reusable: false,
        created_at: expect.any(String),
        updated_at: created.created_at,
      });
      for (const [, other] of bothRoutes) {
        const there = { ...other.scope, app_id: app.id };
        expect(
          await other.getPolicy({ ...there, policy_id: created.id }),
        ).toEqual(created);
        const { result } = await other.listPolicies(there);
        expect(result[precedence - 1]).toEqual(created);
      }
    }
  }
});

test("a PUT replaces the policy and gives it the last precedence when it sends none, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const at = { ...route.scope, app_id: app.id };
    const before = await route.createPolicy({
      ...at,
      name: "before",
      ...rules,
      ...full,
    });
    await route.createPolicy({ ...at, name: "second", ...rules });
    const own = { ...at, policy_id: before.id };
    const updated = await route.updatePolicy({ ...own, ...rules });
    expect(updated).toEqual({
      id: before.id,
      uid: before.id,
      ...rules,
      exclude: [],
      require: [],
      precedence: 3,
      reusable: false,
      created_at: before.created_at,
      updated_at: expect.any(String),
    });
    expect(await route.getPolicy(own)).toEqual(updated);
    expect(
      await route.updatePolicy({ ...own, ...rules, precedence: 3 }),
    ).toMatchObject({ precedence: 3 });
  }
});

test("a DELETE answers 202 with the id and the application no longer has the policy, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const app = await makeApplication(label);
    const at = { ...route.scope, app_id: app.id };
    const { id } = await route.createPolicy({ ...at, name: "own", ...rules });
    const own = { ...at, policy_id: id };
    expect(await withStatus(() => route.removePolicy(own))).toEqual({
      status: 202,
      result: { id },
    });
    expect((await refusal(route.getPolicy(own))).status).toBe(404);
    expect((await route.listPolicies(at)).result).toEqual([]);
    expect((await route.get(at)).policies).toEqual([]);
  }
});

test("a missing application gives 404 with code 11021, and a missing policy 404 with code 12083 from GET and PUT and 12135 from DELETE", async () => {
  const app = await makeApplication("missing");
  for (const [, route] of bothRoutes) {
    for (const [app_id, codes] of [
      [nobody, { get: 11021, put: 11021, remove: 11021 }],
      [app.id, { get: 12083, put: 12083, remove: 12135 }],
    ] as const) {
      const at = { ...route.scope, app_id };
      const own = { ...at, policy_id: nobody };
      const answer = async (promise: Promise<unknown>) => {
        const { status, code } = await refusal(promise);
        expect(status).toBe(404);
        return code;
      };
      expect({
        get: await answer(route.getPolicy(own)),
        put: await answer(route.updatePolicy({ ...own, ...rules })),
        remove: await answer(route.removePolicy(own)),
      }).toEqual(codes);
      if (app_id === nobody) {
        expect(await answer(route.listPolicies(at))).toBe(11021);
        expect(await answer(route.createPolicy({ ...at, ...rules }))).toBe(
          11021,
        );
      }
    }
  }
});

test("the POST refuses a policy without a decision or include", async () => {
  const app = await makeApplication("required");
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id, name: "own" };
    expect(
      await refusal(route.createPolicy({ ...at, include: everyone })),
    ).toEqual(invalid("unrecognized policy decision"));
    expect(
      await refusal(route.createPolicy({ ...at, decision: "allow" })),
    ).toEqual(invalid("include field should not be empty"));
  }
  const { result } = await access.listApplicationPolicies({
    account_id,
    app_id: app.id,
  });
  expect(result).toEqual([]);
});

test("every optional member of an application's own policy is returned as sent", async () => {
  const app = await makeApplication("full");
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    const input = { ...rules, ...full };
    const created = await route.createPolicy({ ...at, name: "own", ...input });
    expect(created).toMatchObject(input);
    expect(await route.getPolicy({ ...at, policy_id: created.id })).toEqual(
      created,
    );
  }
});

test("the list is paged, with 200 policies on a page by default, and each page is in the order of precedence but the pages are not, through the account and the zone", async () => {
  const app = await makeApplication("paging");
  // Enough for the pages not to be in order by chance.
  const order = [2, 6, 1, 9, 4, 7];
  for (const precedence of order) {
    await access.createApplicationPolicy({
      account_id,
      app_id: app.id,
      precedence,
      ...rules,
    });
  }
  const sorted = order.toSorted((a, b) => a - b);
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    const page = async (query: object = {}): Promise<number[]> =>
      (await route.listPolicies({ ...at, ...query })).result.map(
        (p: { precedence: number }) => p.precedence,
      );
    expect((await route.listPolicies(at)).result_info).toEqual({
      page: 1,
      per_page: 200,
      count: 6,
      total_count: 6,
      total_pages: 1,
    });
    expect(await page()).toEqual(sorted);
    for (const per_page of [1, 2]) {
      const pages: number[][] = [];
      for (let n = 1; n <= 6 / per_page; n++) {
        const entries = await page({ per_page, page: n });
        expect(entries).toEqual(entries.toSorted((a, b) => a - b));
        pages.push(entries);
      }
      const all = pages.flat();
      expect(all.toSorted((a, b) => a - b)).toEqual(sorted);
      if (per_page === 1) expect(all).not.toEqual(sorted);
    }
    expect(await page({ per_page: 1, page: 7 })).toEqual([]);
  }
});
