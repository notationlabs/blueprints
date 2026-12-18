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
  otherZoneName,
  raw,
  settle,
  track,
  unique,
  until,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const zoneResource = `com.cloudflare.api.account.zone.${zone_id}`;
// Every group that grants some of the calls, and the calls of `attempts` that
// it allows.
const reads = ["app", "cas"];
const policyReads = ["applicationPolicies", "usage"];
const writes = ["create", "update", "settings", "revoke"];
const policyWrites = ["createPolicy", "createOwn"];
const groups: Record<string, string[]> = {
  "Access: Apps Read": reads,
  "Access: Apps Revoke": ["revoke"],
  "Access: Apps Write": [...reads, ...writes],
  "Access: Policies Read": policyReads,
  "Access: Policies Write": [...policyReads, ...policyWrites],
  "Access: Apps and Policies Read": [...reads, ...policyReads],
  "Access: Apps and Policies Revoke": ["revoke"],
  "Access: Apps and Policies Write": [
    ...reads,
    ...writes,
    ...policyReads,
    ...policyWrites,
  ],
  "Zero Trust Read": [...reads, ...policyReads],
  "Zero Trust Write": [...reads, ...writes, ...policyReads, ...policyWrites],
  "Workers KV Storage Read": [],
};

let app: Awaited<ReturnType<typeof makeApplication>>;
let policy: Awaited<ReturnType<typeof makePolicy>>;
let clients: Map<string, Access>;
let zoneClient: Access;

beforeAll(async () => {
  policy = await makePolicy("target");
  app = await makeApplication("target", { policies: [{ id: policy.id }] });
  const available: { id: string; name: string; scopes: string[] }[] = await raw(
    "GET /accounts/{account_id}/tokens/permission_groups",
  );
  const idOf = (name: string, scope: string) =>
    available.find((g) => g.name === name && g.scopes.includes(scope))!.id;
  const account = "com.cloudflare.api.account";
  clients = new Map();
  for (const name of Object.keys(groups)) {
    const token = await makeToken(idOf(name, account));
    clients.set(name, new Access({ token }));
  }
  const token = await makeToken(
    idOf("Access: Apps and Policies Write", `${account}.zone`),
    zoneResource,
  );
  zoneClient = new Access({ token });
  // A new token is refused for some seconds after it is created.
  for (const client of [...clients.values(), zoneClient]) {
    await until(async () => {
      const r = await settle(client.listApplications({ account_id }));
      return r.ok || r.error.status === 403;
    });
  }
  await until(
    async () =>
      (await settle(zoneClient.getZoneApplication({ zone_id, app_id: app.id })))
        .ok,
  );
});

// "ok", or the status and code of the refusal.
async function answer(promise: Promise<unknown>) {
  const r = await settle(promise);
  return r.ok ? "ok" : `${r.error.status} ${r.error.code}`;
}

// What each call answers.
async function attempts(client: Access) {
  const at = { account_id, app_id: app.id };
  const rules = { decision: "allow" as const, include: everyone };
  const calls = {
    app: () => client.getApplication(at),
    cas: () => client.listApplicationCas({ account_id }),
    create: async () => {
      // An application with a policy of its own.
      const created = await client.createApplication({
        account_id,
        name: unique("permission"),
        type: "self_hosted",
        domain: hostname("permission"),
        policies: [{ name: "own", ...rules }],
      });
      track.application(created.id);
    },
    update: () =>
      client.updateApplication({
        ...at,
        name: app.name,
        type: "self_hosted",
        domain: app.domain,
      }),
    settings: () => client.updateApplicationSettings(at),
    revoke: () => client.revokeApplicationTokens(at),
    applicationPolicies: () => client.listApplicationPolicies(at),
    usage: () => client.getPolicyUsage({ account_id, policy_id: policy.id }),
    createPolicy: async () => {
      const created = await client.createPolicy({
        account_id,
        name: unique("permission"),
        ...rules,
      });
      track.policy(created.id);
    },
    createOwn: () =>
      client.createApplicationPolicy({ ...at, name: "own", ...rules }),
  };
  const answers: Record<string, string> = {};
  for (const [name, send] of Object.entries(calls)) {
    answers[name] = await answer(send());
  }
  return answers;
}

test("each permission group allows the calls that it names on the account's applications and policies, and the others are refused", async () => {
  for (const [name, allowed] of Object.entries(groups)) {
    // Edge locations learn of a new token at different times.
    const answers = await until(async () => {
      const found = await attempts(clients.get(name)!);
      return allowed.every((c) => found[c] === "ok") && found;
    }, 60_000);
    for (const [attempt, answer] of Object.entries(answers)) {
      const refused = attempt === "cas" ? "403 10000" : "403 1010";
      expect(answer, `${name}: ${attempt}`).toBe(
        allowed.includes(attempt) ? "ok" : refused,
      );
    }
  }
});

test("the lists answer every token, with the applications for a group that reads or revokes applications, the policies for one that reads policies, and else nothing", async () => {
  for (const [name, allowed] of Object.entries(groups)) {
    const client = clients.get(name)!;
    const list = { account_id, per_page: 1000 };
    const apps = (await client.listApplications(list)).result;
    const policies = (await client.listPolicies(list)).result;
    const readsApps = allowed.includes("app") || name.endsWith("Revoke");
    const readsPolicies = allowed.includes("usage");
    expect(
      [
        apps.some((a) => a.id === app.id),
        policies.some((p) => p.id === policy.id),
      ],
      name,
    ).toEqual([readsApps, readsPolicies]);
    if (!readsApps) expect(apps).toEqual([]);
    if (!readsPolicies) expect(policies).toEqual([]);
  }
});

test("a token with the permission on one zone reads and changes the zone's applications through the zone, and is refused the same calls through the account", async () => {
  const at = { zone_id, app_id: app.id };
  const refused = {
    app: "403 1010",
    cas: "403 10000",
    create: "403 1010",
    update: "403 1010",
    settings: "403 1010",
    revoke: "403 1010",
    applicationPolicies: "403 1010",
    usage: "403 1010",
    createPolicy: "403 1010",
    createOwn: "403 1010",
  };
  expect(await attempts(zoneClient)).toEqual(refused);

  expect(await zoneClient.getZoneApplication(at)).toMatchObject({
    id: app.id,
  });
  const { result } = await zoneClient.listZoneApplications({ zone_id });
  expect(result.some((a) => a.id === app.id)).toBe(true);
  const policies = await zoneClient.listZoneApplicationPolicies(at);
  expect(policies.result.map((p) => p.id)).toContain(policy.id);
  const created = await zoneClient.createZoneApplication({
    zone_id,
    name: unique("zone"),
    type: "self_hosted",
    domain: hostname("zone"),
  });
  track.application(created.id);
  const own = { zone_id, app_id: created.id };
  expect(
    await zoneClient.updateZoneApplication({
      ...own,
      name: created.name,
      type: "self_hosted",
      domain: created.domain,
      session_duration: "1h",
    }),
  ).toMatchObject({ id: created.id, session_duration: "1h" });
  await zoneClient.updateZoneApplicationSettings(own);
  await zoneClient.deleteZoneApplication(own);
  const outside = await makeApplication("outside", {
    domain: hostname("outside", otherZoneName),
  });
  const listed = await zoneClient.listApplications({ account_id });
  expect(listed.result.some((a) => a.id === outside.id)).toBe(false);
});

test("a token without an Access permission is refused by the calls on one application", async () => {
  const client = clients.get("Workers KV Storage Read")!;
  const at = { account_id, app_id: app.id };
  const answers = await attempts(client);
  expect(new Set(Object.values(answers))).toEqual(
    new Set(["403 1010", "403 10000"]),
  );
  expect({
    remove: await answer(client.deleteApplication(at)),
    putSettings: await answer(client.replaceApplicationSettings(at)),
    check: await answer(
      client.checkApplicationPolicies({ ...at, user_id: "x" }),
    ),
  }).toEqual({
    remove: "403 1010",
    putSettings: "403 1010",
    check: "403 10000",
  });
  const zone = { zone_id, app_id: app.id };
  for (const send of [
    () => client.getZoneApplication(zone),
    () => client.listZoneApplicationPolicies(zone),
    () => client.updateZoneApplicationSettings(zone),
  ]) {
    const r = await settle<unknown>(send());
    expect(r.ok ? "ok" : `${r.error.status} ${r.error.code}`).toBe("403 10000");
  }
  expect(await access.getApplication(at)).toMatchObject({ id: app.id });
});
