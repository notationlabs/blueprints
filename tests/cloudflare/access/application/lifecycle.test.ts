import { afterAll, expect, test } from "vitest";
import type { CloudflareError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  everyone,
  failure,
  hostname,
  makeApplication,
  makePolicy,
  nobody,
  refusal,
  settle,
  track,
  unique,
  until,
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

test("a PUT changes the type and keeps the id and aud", async () => {
  const domain = hostname("type");
  const app = await makeApplication("type", {
    domain,
    custom_deny_message: "no",
  });
  const at = { account_id, app_id: app.id, name: app.name, domain } as const;
  for (const type of ["ssh", "vnc", "bookmark", "self_hosted"] as const) {
    const updated = await access.updateApplication({ ...at, type });
    expect(updated).toMatchObject({ id: app.id, aud: app.aud, type });
    expect(updated).not.toHaveProperty("custom_deny_message");
    if (type === "bookmark") expect(updated).not.toHaveProperty("destinations");
    expect(await access.getApplication({ account_id, app_id: app.id })).toEqual(
      updated,
    );
  }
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

    // The DELETE can fail with code 10001 while the CA is new.
    const removed = await until(() =>
      route
        .remove({ ...route.scope, app_id: app.id })
        .catch((error: CloudflareError) => {
          if (error.code !== "10001") throw error;
        }),
    );
    expect(removed).toEqual({ id: app.id });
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

test("GET takes the aud in place of the id", async () => {
  const app = await makeApplication("aud");
  expect(await access.getApplication({ account_id, app_id: app.aud })).toEqual(
    app,
  );
});

test("revoke_tokens answers 202 with a null result, through the account and the zone", async () => {
  const app = await makeApplication("revoke");
  for (const [, route] of bothRoutes) {
    expect(await route.revoke({ ...route.scope, app_id: app.id })).toBeNull();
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
