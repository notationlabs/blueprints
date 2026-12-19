import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import type { CloudflareError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  access,
  account_id,
  anyIdentityProvider,
  bothRoutes,
  cleanUp,
  deleteWithCa,
  everyone,
  failure,
  hostname,
  makeApplication,
  makePolicy,
  makeTag,
  nobody,
  refusal,
  settle,
  track,
  unique,
  withStatus,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

const uuid = /^[0-9a-f-]{36}$/;

// Every optional member of a self-hosted application that the test account
// can set.
export const optional = {
  allow_iframe: true,
  app_launcher_visible: false,
  cors_headers: {
    allowed_headers: ["x-a"],
    allowed_methods: ["GET"],
    allowed_origins: ["https://example.com"],
    allow_credentials: true,
    max_age: 10,
  },
  custom_deny_message: "no",
  custom_deny_url: "https://example.com/deny",
  custom_non_identity_deny_url: "https://example.com/other",
  eager_redirect_cookie_setting: false,
  enable_binding_cookie: true,
  http_only_cookie_attribute: false,
  logo_url: "https://example.com/logo.png",
  path_cookie_attribute: true,
  read_service_tokens_from_header: "Authorization",
  same_site_cookie_attribute: "strict" as const,
  service_auth_401_redirect: true,
  session_duration: "2h",
  skip_interstitial: true,
};

test("a create returns the assigned id, uid and aud with the defaults, and the GET and the list return the same application, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const name = unique(label);
    const domain = `${name}.${zoneName}`;
    const created = await route.create({
      ...route.scope,
      name,
      type: "self_hosted",
      domain,
    });
    track.application(created.id);
    expect(created).toEqual({
      id: expect.stringMatching(uuid),
      uid: created.id,
      aud: expect.stringMatching(/^[0-9a-f]{64}$/),
      type: "self_hosted",
      name,
      domain,
      self_hosted_domains: [domain],
      destinations: [{ type: "public", uri: domain }],
      policies: [],
      allowed_idps: [],
      tags: [],
      app_launcher_visible: true,
      auto_redirect_to_identity: false,
      session_duration: "24h",
      enable_binding_cookie: false,
      http_only_cookie_attribute: true,
      options_preflight_bypass: false,
      eager_redirect_cookie_setting: true,
      created_at: expect.any(String),
      updated_at: created.created_at,
    });
    for (const [, other] of bothRoutes) {
      const at = { ...other.scope, app_id: created.id };
      expect(await other.get(at)).toEqual(created);
      const { result } = await other.list(other.scope);
      expect(result.find((a: any) => a.id === created.id)).toEqual(created);
    }
    expect(JSON.stringify(created)).not.toContain(account_id);
  }
});

test("every optional member of a self-hosted application is returned as sent by the POST, the GET and the list, through the account and the zone", async () => {
  for (const [label, route] of bothRoutes) {
    const created = await route.create({
      ...route.scope,
      name: unique(label),
      type: "self_hosted",
      domain: hostname(label),
      ...optional,
    });
    track.application(created.id);
    expect(created).toMatchObject(optional);
    const at = { ...route.scope, app_id: created.id };
    expect(await route.get(at)).toEqual(created);
    const { result } = await route.list(route.scope);
    expect(result.find((a: any) => a.id === created.id)).toEqual(created);
  }
});

test("a PUT resets the members that it omits, except policies and eager_redirect_cookie_setting, and keeps the id, aud and created_at, through the account and the zone", async () => {
  const policy = await makePolicy("put");
  for (const [label, route] of bothRoutes) {
    const base = {
      ...route.scope,
      name: unique(label),
      type: "self_hosted",
      domain: hostname(label),
    };
    const before = await route.create({
      ...base,
      ...optional,
      policies: [{ id: policy.id }],
    });
    track.application(before.id);
    const updated = await route.update({ ...base, app_id: before.id });
    const { domain } = base;
    expect(updated).toEqual({
      id: before.id,
      uid: before.id,
      aud: before.aud,
      created_at: before.created_at,
      updated_at: expect.any(String),
      type: "self_hosted",
      name: base.name,
      domain,
      self_hosted_domains: [domain],
      destinations: [{ type: "public", uri: domain }],
      allowed_idps: [],
      tags: [],
      app_launcher_visible: true,
      auto_redirect_to_identity: false,
      session_duration: "24h",
      enable_binding_cookie: false,
      http_only_cookie_attribute: true,
      options_preflight_bypass: false,
      // Kept.
      policies: before.policies,
      eager_redirect_cookie_setting: false,
    });
    expect(before.policies).toMatchObject([{ id: policy.id, precedence: 1 }]);
    expect(await route.get({ ...route.scope, app_id: before.id })).toEqual(
      updated,
    );
    const reset = await route.update({
      ...base,
      app_id: before.id,
      eager_redirect_cookie_setting: true,
    });
    expect(reset.eager_redirect_cookie_setting).toBe(true);
  }
});

test("a PUT or POST without a name names the application after its domain, and a PUT changes the name", async () => {
  const domain = hostname("name");
  const app = await makeApplication("name", { domain });
  const at = {
    account_id,
    app_id: app.id,
    type: "self_hosted",
    domain,
  } as const;
  const name = unique("renamed");
  expect((await access.updateApplication({ ...at, name })).name).toBe(name);
  expect((await access.updateApplication(at)).name).toBe(domain);
  expect((await access.updateApplication({ ...at, name: "" })).name).toBe(
    domain,
  );
  const other = hostname("name");
  const unnamed = await access.createApplication({
    account_id,
    type: "self_hosted",
    domain: other,
  });
  track.application(unnamed.id);
  expect(unnamed.name).toBe(other);
});

test("a PUT without tags, allowed_idps, options_preflight_bypass and oauth_configuration resets them, through the account and the zone", async () => {
  const members = {
    allowed_idps: [await anyIdentityProvider()],
    auto_redirect_to_identity: true,
    tags: [await makeTag()],
    options_preflight_bypass: true,
    oauth_configuration: { enabled: true },
  };
  for (const [label, route] of bothRoutes) {
    const base = { name: unique(label), type: "self_hosted" as const };
    const app = await makeApplication(label, { ...base, ...members });
    expect(app).toMatchObject(members);
    const updated = await route.update({
      ...route.scope,
      ...base,
      app_id: app.id,
      domain: app.domain,
    });
    expect(updated).toMatchObject({
      allowed_idps: [],
      auto_redirect_to_identity: false,
      tags: [],
      options_preflight_bypass: false,
    });
    expect(updated).not.toHaveProperty("oauth_configuration");
    expect(await route.get({ ...route.scope, app_id: app.id })).toEqual(
      updated,
    );
  }
});

test("a PUT changes the type and keeps the id, aud and policies, and drops the members that the new type does not take, though they are sent", async () => {
  const domain = hostname("type");
  const reusable = await makePolicy("type");
  const custom_deny_message = "no";
  const app = await makeApplication("type", {
    domain,
    custom_deny_message,
    policies: [
      { id: reusable.id },
      { name: "own", decision: "allow", include: everyone },
    ],
  });
  const at = { account_id, app_id: app.id };
  const target_attributes = { hostname: ["bp-none"] };
  for (const [change, takes] of [
    [{ type: "ssh", domain }, true],
    [{ type: "bookmark", domain }, false],
    [{ type: "vnc", domain }, true],
    [
      {
        type: "infrastructure",
        target_criteria: [{ port: 22, protocol: "SSH", target_attributes }],
      },
      false,
    ],
    [{ type: "self_hosted", domain }, true],
  ] as const) {
    const updated = await access.updateApplication({
      ...at,
      name: app.name,
      custom_deny_message,
      ...change,
    } as never);
    const { type } = change;
    expect(updated, type).toMatchObject({ id: app.id, aud: app.aud, type });
    expect(updated.custom_deny_message, type).toBe(
      takes ? custom_deny_message : undefined,
    );
    if (!takes) expect(updated, type).not.toHaveProperty("destinations");
    expect(updated.policies, type).toEqual(app.policies);
    expect(await access.getApplication(at)).toEqual(updated);
  }
});

test("updated_at of an application changes with a PUT and the settings calls, also when they change nothing, through the account and the zone, and not with the calls on its policies, CA and sessions", async () => {
  const app = await makeApplication("updated");
  const at = { account_id, app_id: app.id };
  const rules = { decision: "allow" as const, include: everyone };
  // The times have a resolution of one second.
  const changes = async (send: () => Promise<unknown>) => {
    const before = (await access.getApplication(at)).updated_at;
    await sleep(1500);
    await send();
    return (await access.getApplication(at)).updated_at !== before;
  };
  for (const [, route] of bothRoutes) {
    const here = { ...route.scope, app_id: app.id };
    for (const send of [
      () =>
        route.update({
          ...here,
          name: app.name,
          type: "self_hosted",
          domain: app.domain,
        }),
      () => route.patchSettings(here),
      () => route.putSettings(here),
    ]) {
      expect(await changes(send)).toBe(true);
    }
  }
  let policy_id = "";
  for (const send of [
    async () => {
      const own = { ...at, name: "own", ...rules };
      policy_id = (await access.createApplicationPolicy(own)).id;
    },
    () => access.updateApplicationPolicy({ ...at, policy_id, ...rules }),
    () => access.deleteApplicationPolicy({ ...at, policy_id }),
    () => access.createApplicationCa(at),
    () => access.revokeApplicationTokens(at),
  ]) {
    expect(await changes(send)).toBe(false);
  }
});

test("two applications can have the same name", async () => {
  const name = unique("same");
  const [a, b] = [
    await makeApplication("same", { name }),
    await makeApplication("same", { name }),
  ];
  expect(b.name).toBe(a.name);
  expect(b.id).not.toBe(a.id);
});

test("a DELETE answers 202 with the id, deletes the application's own policies and CA, and keeps the reusable policies, and the hostname can be used again at once", async () => {
  for (const [label, route] of bothRoutes) {
    const reusable = await makePolicy(label);
    const domain = hostname(label);
    const app = await makeApplication(label, {
      domain,
      policies: [{ id: reusable.id }],
    });
    const at = { account_id, app_id: app.id };
    const own = await access.createApplicationPolicy({
      ...at,
      name: "own",
      decision: "allow",
      include: everyone,
    });
    const ca = await access.createApplicationCa(at);

    const removed = await deleteWithCa(() =>
      withStatus(() => route.remove({ ...route.scope, app_id: app.id })),
    );
    expect(removed).toEqual({ status: 202, result: { id: app.id } });
    expect(await refusal(access.getApplication(at))).toMatchObject({
      status: 404,
      code: 11021,
    });
    expect(
      await refusal(access.getPolicy({ account_id, policy_id: own.id })),
    ).toMatchObject({ status: 404, code: 12135 });
    const cas = await access.listApplicationCas({ account_id, per_page: 1000 });
    expect(cas.result.map((c) => c.id)).not.toContain(ca.id);
    expect(
      await access.getPolicy({ account_id, policy_id: reusable.id }),
    ).toMatchObject({ id: reusable.id, app_count: 0 });

    const again = await makeApplication(label, { domain });
    expect(again.id).not.toBe(app.id);
    expect(again.aud).not.toBe(app.aud);
  }
});

test("each call on an application that does not exist fails with 404, code 11021, and one on an id that is not a UUID with 404, code 12045, or 405, code 10405", async () => {
  for (const [label, route] of bothRoutes) {
    for (const app_id of [nobody, "zzz"]) {
      const at = { ...route.scope, app_id };
      const update = { type: "self_hosted", domain: hostname("missing") };
      for (const [name, send] of Object.entries({
        get: () => route.get(at),
        remove: () => route.remove(at),
        update: () => route.update({ ...at, ...update }),
        putSettings: () => route.putSettings(at),
        patchSettings: () => route.patchSettings(at),
        revoke: () => route.revoke(at),
        check: () => route.check({ ...at, user_id: nobody }),
      })) {
        // Some calls have no route for an id that is not a UUID.
        const unrouted =
          label === "account"
            ? ["remove"]
            : ["remove", "update", "putSettings", "patchSettings"];
        expect(await refusal(send()), `${label} ${name}`).toMatchObject(
          app_id === nobody
            ? { status: 404, code: 11021 }
            : unrouted.includes(name)
              ? { status: 405, code: 10405 }
              : { status: 404, code: 12045 },
        );
      }
    }
  }
});

test("one of several concurrent creates of a hostname succeeds, and the others are refused with 409, code 11010", async () => {
  const domain = hostname("race");
  const results = await Promise.all(
    [1, 2, 3].map(() =>
      settle(
        access.createApplication({
          account_id,
          name: unique("race"),
          type: "self_hosted",
          domain,
        }),
      ),
    ),
  );
  for (const r of results) if (r.ok) track.application(r.body.id);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  for (const r of results) {
    if (!r.ok) expect(r.error).toMatchObject({ code: "11010", status: 409 });
  }
  const { result } = await access.listApplications({ account_id, domain });
  expect(result).toHaveLength(1);
});

test("the calls that read an application, revoke its sessions, read, list and create its policies, or read and create its CA take the aud in place of the id, the PUT and settings calls only through the account, and the DELETE calls not", async () => {
  const app = await makeApplication("aud");
  for (const [via, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.aud };
    const answer = async (send: Promise<unknown>) => {
      const r = await settle(send);
      return r.ok ? "ok" : r.error.code;
    };
    expect(await route.get(at)).toEqual(
      await access.getApplication({ account_id, app_id: app.id }),
    );
    const rules = { include: everyone, decision: "allow" };
    const own = await route.createPolicy({ ...at, ...rules });
    const policy = { ...at, policy_id: own.id };
    const changes = via === "account" ? "ok" : "10405";
    expect({
      revoke: await answer(route.revoke(at)),
      check: await answer(route.check({ ...at, user_id: nobody })),
      getPolicy: await answer(route.getPolicy(policy)),
      updatePolicy: await answer(route.updatePolicy({ ...policy, ...rules })),
      removePolicy: await answer(route.removePolicy(policy)),
      listPolicies: await answer(route.listPolicies(at)),
      getCa: await answer(route.getCa(at)),
      createCa: await answer(route.createCa(at)),
      update: await answer(
        route.update({
          ...at,
          name: app.name,
          type: "self_hosted",
          domain: app.domain,
        }),
      ),
      patchSettings: await answer(route.patchSettings(at)),
      putSettings: await answer(route.putSettings(at)),
      removeCa: await answer(route.removeCa(at)),
      remove: await answer(route.remove(at)),
    }).toEqual({
      revoke: "ok",
      // The application was found, and the user or the CA was not.
      check: "12097",
      getPolicy: "ok",
      updatePolicy: changes,
      removePolicy: "10405",
      listPolicies: "ok",
      getCa: via === "account" ? "12112" : "ok",
      createCa: via === "account" ? "ok" : "12118",
      update: changes,
      patchSettings: changes,
      putSettings: changes,
      removeCa: "10405",
      remove: "10405",
    });
  }
});

test("revoke_tokens answers 202 with a null result, through the account and the zone", async () => {
  const app = await makeApplication("revoke");
  for (const [, route] of bothRoutes) {
    const at = { ...route.scope, app_id: app.id };
    expect(await withStatus(() => route.revoke(at))).toEqual({
      status: 202,
      result: null,
    });
  }
});

test("user_policy_checks without a user_id, or with one of no user, is refused with 400, code 12097", async () => {
  const app = await makeApplication("check");
  for (const [, route] of bothRoutes) {
    for (const user_id of [undefined, nobody]) {
      const error = await failure(
        route.check({ ...route.scope, app_id: app.id, user_id }),
      );
      expect(error).toMatchObject({ code: "12097", status: 400 });
    }
  }
});
