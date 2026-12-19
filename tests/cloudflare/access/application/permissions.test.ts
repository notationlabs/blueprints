import { afterAll, beforeAll, expect, test } from "vitest";
import { Access } from "../../../../blueprints/cloudflare/access.ts";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  hostname,
  makeApplication,
  makePolicy,
  makeToken,
  nobody,
  raw,
  routesOf,
  settle,
  track,
  type Route,
  unique,
  until,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

// The calls on applications and their CA, and the calls on policies, that each
// kind of permission allows.
const readApps = ["get", "check", "getCa", "listCas"];
const writeApps = [
  ...readApps,
  "update",
  "patchSettings",
  "putSettings",
  "revoke",
  "removeCa",
  "createCa",
  "create",
  "remove",
];
const readPolicies = [
  "listPolicies",
  "getPolicy",
  "getReusable",
  "getPolicyUsage",
];
const writePolicies = [
  ...readPolicies,
  "createPolicy",
  "updatePolicy",
  "removePolicy",
  "makeReusable",
  "createReusable",
  "updateReusable",
  "removeReusable",
];
const groups: Record<string, string[]> = {
  "Access: Apps Read": readApps,
  "Access: Apps Revoke": ["revoke"],
  "Access: Apps Write": writeApps,
  "Access: Policies Read": readPolicies,
  "Access: Policies Write": writePolicies,
  "Access: Apps and Policies Read": [...readApps, ...readPolicies],
  "Access: Apps and Policies Revoke": ["revoke"],
  "Access: Apps and Policies Write": [...writeApps, ...writePolicies],
  "Zero Trust Read": [...readApps, ...readPolicies],
  "Zero Trust Write": [...writeApps, ...writePolicies],
  "Workers KV Storage Read": [],
};
// The only groups that can be granted on a zone.
const zoneGroups = [
  "Access: Apps and Policies Read",
  "Access: Apps and Policies Revoke",
  "Access: Apps and Policies Write",
];

const account = "com.cloudflare.api.account";
const clients = {
  account: new Map<string, Access>(),
  zone: new Map(),
} as Record<"account" | "zone", Map<string, Access>>;
let app: Awaited<ReturnType<typeof makeApplication>>;
let policy: Awaited<ReturnType<typeof makePolicy>>;

beforeAll(async () => {
  policy = await makePolicy("target");
  app = await makeApplication("target", { policies: [{ id: policy.id }] });
  const available: { id: string; name: string; scopes: string[] }[] = await raw(
    "GET /accounts/{account_id}/tokens/permission_groups",
  );
  const client = async (name: string, scope: string, resource?: string) => {
    const group = available.find(
      (g) => g.name === name && g.scopes.includes(scope),
    )!;
    return new Access({ token: await makeToken(group.id, resource) });
  };
  for (const name of Object.keys(groups)) {
    clients.account.set(name, await client(name, account));
  }
  for (const name of zoneGroups) {
    const scope = `${account}.zone`;
    clients.zone.set(name, await client(name, scope, `${scope}.${zone_id}`));
  }
  // The groups that can be granted on a zone are the ones above.
  expect(
    available
      .filter((g) => g.scopes.includes(`${account}.zone`))
      .map((g) => g.name)
      .filter((name) => /^Access: (Apps|Policies)|^Zero Trust /.test(name))
      .sort(),
  ).toEqual(zoneGroups);
});

const rules = { decision: "allow" as const, include: everyone };

/**
 * Sends every call with `client` through one route, on resources that the
 * tests' own token made for it, and returns the answers: "ok" or the status
 * and code of the refusal. The calls in `allowed` are sent again while a new
 * token is refused.
 */
async function attempts(
  client: Access,
  via: "account" | "zone",
  allowed: string[],
) {
  const target = await makeApplication("target");
  const at = { account_id, app_id: target.id };
  const own = await access.createApplicationPolicy({
    ...at,
    name: unique("own"),
    ...rules,
  });
  const second = await access.createApplicationPolicy({
    ...at,
    name: "second",
    ...rules,
  });
  const route = routesOf(client)[via] as unknown as Route;
  const here = { ...route.scope, app_id: target.id };
  const replacement = {
    name: target.name,
    type: "self_hosted",
    domain: target.domain,
  };
  const calls: Record<string, () => Promise<unknown>> = {
    get: () => route.get(here),
    check: () => route.check({ ...here, user_id: nobody }),
    listCas: () => route.listCas(route.scope),
    listPolicies: () => route.listPolicies(here),
    getPolicy: () => route.getPolicy({ ...here, policy_id: own.id }),
    update: () => route.update({ ...here, ...replacement }),
    patchSettings: () => route.patchSettings(here),
    putSettings: () => route.putSettings(here),
    revoke: () => route.revoke(here),
    createPolicy: () => route.createPolicy({ ...here, name: "new", ...rules }),
    updatePolicy: () =>
      route.updatePolicy({ ...here, policy_id: own.id, ...rules }),
    removePolicy: () => route.removePolicy({ ...here, policy_id: second.id }),
    // The application has no CA yet, which the DELETE accepts.
    removeCa: () => route.removeCa(here),
    createCa: () => route.createCa(here),
    getCa: () => route.getCa(here),
    create: async () => {
      // An application with a policy of its own.
      const created = await route.create({
        ...route.scope,
        name: unique("permission"),
        type: "self_hosted",
        domain: hostname("permission"),
        policies: [{ name: "own", ...rules }],
      });
      track.application(created.id);
    },
  };
  if (via === "account") {
    const reusable = await makePolicy("permission");
    const there = { account_id, policy_id: reusable.id };
    Object.assign(calls, {
      getReusable: () => client.getPolicy(there),
      getPolicyUsage: () => client.getPolicyUsage(there),
      updateReusable: () => client.updatePolicy({ ...there, ...rules }),
      removeReusable: () => client.deletePolicy(there),
      createReusable: async () => {
        const name = unique("permission");
        const created = await client.createPolicy({
          account_id,
          name,
          ...rules,
        });
        track.policy(created.id);
      },
      makeReusable: async () => {
        // First, since the policy can be reusable though the call fails.
        track.policy(own.id);
        await client.makeApplicationPolicyReusable({
          ...at,
          policy_id: own.id,
        });
      },
    });
  }
  // Not the application that has a new CA.
  const doomed = await makeApplication("doomed");
  calls.remove = () => route.remove({ ...route.scope, app_id: doomed.id });

  const answers: Record<string, string> = {};
  for (const [name, send] of Object.entries(calls)) {
    answers[name] = await until(async () => {
      const r = await settle(send());
      if (r.ok) return "ok";
      const { status, code } = r.error;
      // A permitted call on a user that does not exist, or on an application
      // without a CA.
      if (name === "check" && code === "12097") return "ok";
      if (name === "getCa" && code === "12112") return "ok";
      // Edge locations learn of a new token at different times.
      if (status === 401) return false;
      if (status === 403 && allowed.includes(name)) return false;
      return `${status} ${code}`;
    }, 60_000);
  }
  return answers;
}

// What the calls answer to a token that is allowed only some of them.
const expected = (
  answers: Record<string, string>,
  allowed: string[],
  via: "account" | "zone",
) =>
  Object.fromEntries(
    Object.keys(answers).map((name) => [
      name,
      allowed.includes(name)
        ? "ok"
        : via === "zone" || name === "check" || name.includes("Ca")
          ? "403 10000"
          : "403 1010",
    ]),
  );

test("each permission group on the account allows the calls that it names, through the account and the zone, and the others are refused with 403, code 1010 or 10000", async () => {
  for (const [name, allowed] of Object.entries(groups)) {
    const client = clients.account.get(name)!;
    // Both settle before a failure is thrown, so that neither creates
    // resources during the cleanup.
    const results = await Promise.allSettled(
      (["account", "zone"] as const).map(async (via) => {
        const answers = await attempts(client, via, allowed);
        expect(Object.keys(answers)).toHaveLength(via === "account" ? 23 : 17);
        expect(answers, `${name} through the ${via}`).toEqual(
          expected(answers, allowed, via),
        );
      }),
    );
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
    }
  }
});

test("a permission group on one zone allows the same calls through the zone, and none through the account", async () => {
  for (const name of zoneGroups) {
    const client = clients.zone.get(name)!;
    const allowed = groups[name]!;
    const zone = await attempts(client, "zone", allowed);
    expect(zone, name).toEqual(expected(zone, allowed, "zone"));
    const through = await attempts(client, "account", []);
    expect(through, name).toEqual(expected(through, [], "account"));
    const list = { account_id, per_page: 1000 };
    expect((await client.listApplications(list)).result, name).toEqual([]);
  }
});

test("the account's lists answer every token, with the applications for a group that reads or revokes applications, the policies for one that reads policies, and else nothing, and the zone's list refuses a token that can't read or revoke applications", async () => {
  for (const [name, allowed] of Object.entries(groups)) {
    const client = clients.account.get(name)!;
    const list = { account_id, per_page: 1000 };
    const apps = (await client.listApplications(list)).result;
    const policies = (await client.listPolicies(list)).result;
    const readsApps = allowed.includes("get") || allowed.includes("revoke");
    const readsPolicies = allowed.includes("getReusable");
    expect(
      [
        apps.some((a) => a.id === app.id),
        policies.some((p) => p.id === policy.id),
      ],
      name,
    ).toEqual([readsApps, readsPolicies]);
    if (!readsApps) expect(apps).toEqual([]);
    if (!readsPolicies) expect(policies).toEqual([]);

    const r = await settle(client.listZoneApplications({ zone_id }));
    if (readsApps) {
      expect(r.ok && r.body.result.some((a) => a.id === app.id)).toBe(true);
    } else {
      expect(!r.ok && `${r.error.status} ${r.error.code}`).toBe("403 10000");
    }
  }
  for (const name of zoneGroups) {
    const { result } = await clients.zone
      .get(name)!
      .listZoneApplications({ zone_id });
    expect(result.some((a) => a.id === app.id)).toBe(true);
  }
});
