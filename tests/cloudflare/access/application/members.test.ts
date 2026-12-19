import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  bothRoutes,
  cleanUp,
  hostname,
  invalid,
  makeApplication,
  makeTag,
  nobody,
  raw,
  refusal,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

type Input = Partial<Parameters<typeof access.createApplication>[0]>;

// Expects that the POST and the PUT refuse `input`, through the account and
// the zone, and that the PUT then leaves the application as it was.
async function bothRefuse(input: Input, message: string | RegExp) {
  const app = await makeApplication("bad");
  for (const [, route] of bothRoutes) {
    const request = {
      ...route.scope,
      name: unique("bad"),
      type: "self_hosted",
      domain: hostname("bad"),
      ...input,
    };
    for (const send of [
      () => route.create(request),
      () => route.update({ ...request, app_id: app.id }),
    ]) {
      expect(await refusal(send())).toEqual({
        ...invalid(""),
        message:
          typeof message === "string"
            ? `invalid_request: ${message}`
            : expect.stringMatching(message),
      });
    }
    expect(await route.get({ ...route.scope, app_id: app.id })).toEqual(app);
  }
}

test("the POST and the PUT refuse the same invalid members", async () => {
  await bothRefuse(
    { session_duration: "soon" },
    "session_duration is invalid, must be a non-negative duration in the format '24h' or '10h45m'",
  );
  await bothRefuse(
    { auto_redirect_to_identity: true },
    "allowed_idps must be provided and have only one identity provider for auto_redirect_to_identity to be set to true",
  );
  await bothRefuse(
    {
      options_preflight_bypass: true,
      cors_headers: { allow_all_origins: true },
    },
    "cannot enable options_preflight_bypass with cors_headers set on the application",
  );
  await bothRefuse(
    { same_site_cookie_attribute: "odd" as never },
    "same_site_cookie_attribute is invalid",
  );
  await bothRefuse(
    { read_service_tokens_from_header: "X-Token" },
    "read_service_tokens_from_header must be one of [Authorization]",
  );
  for (const assertion_alg of ["RS256", "ML-DSA-44"] as const) {
    await bothRefuse(
      { assertion_alg },
      "assertion_alg requires post-quantum signing keys; set enable_post_quantum_keys in the Access key configuration",
    );
  }
  await bothRefuse(
    { allow_authenticate_via_warp: true },
    "allow_authenticate_via_warp cannot be set until a Cloudflare One Client Authentication session duration is set for the account. Configure one under Access > Settings.",
  );
  await bothRefuse(
    { use_clientless_isolation_app_launcher_url: true },
    /use_clientless_isolation_app_launcher_url can only be enabled for apps with /,
  );
  await bothRefuse(
    {
      scim_config: {
        enabled: true,
        remote_uri: "https://example.com/scim",
        idp_uid: nobody,
      },
    },
    "configuring scim_config on apps is not enabled on your account",
  );
});

test("an identity provider, tag, custom page or policy that does not exist is refused by the POST and the PUT", async () => {
  await bothRefuse(
    { allowed_idps: [nobody] },
    "allowed_idps is invalid, check the provided IdP id(s) are valid",
  );
  await bothRefuse(
    { tags: [unique("tag")] },
    "tags contain a tag that does not exist, tags must be created before assigning to an application",
  );
  await bothRefuse(
    { custom_pages: [nobody] },
    "custom_pages is invalid, check the provided custom page ids are valid",
  );
  await bothRefuse(
    { policies: [{ id: nobody }] },
    `policy ${nobody} not found`,
  );
});

test("deleting a tag removes it from the applications that have it", async () => {
  const name = await makeTag();
  const remove = () =>
    raw("DELETE /accounts/{account_id}/access/tags/{name}", { name });
  const app = await makeApplication("tag", { tags: [name] });
  expect(app.tags).toEqual([name]);
  await remove();
  expect(
    (await access.getApplication({ account_id, app_id: app.id })).tags,
  ).toEqual([]);
});

test("unknown members are ignored", async () => {
  const app = await makeApplication("unknown", { bogus: 1 } as never);
  expect(app).not.toHaveProperty("bogus");
});

test("an OAuth configuration gets its client registration defaults from Cloudflare", async () => {
  const app = await makeApplication("oauth", {
    oauth_configuration: { enabled: true },
  });
  expect(app.oauth_configuration).toEqual({
    enabled: true,
    dynamic_client_registration: {
      enabled: true,
      allow_any_on_localhost: true,
      allow_any_on_loopback: true,
    },
  });
  const oauth_configuration = {
    enabled: true,
    dynamic_client_registration: {
      enabled: true,
      allow_any_on_localhost: false,
      allow_any_on_loopback: false,
      allowed_uris: ["https://example.com/callback"],
    },
    grant: { access_token_lifetime: "5m", session_duration: "1h" },
    device_authorization: { enabled: true },
  };
  const updated = await access.updateApplication({
    account_id,
    app_id: app.id,
    name: app.name,
    type: "self_hosted",
    domain: app.domain,
    oauth_configuration,
  });
  expect(updated.oauth_configuration).toEqual(oauth_configuration);
});

test("cors_headers can allow every origin, method and header", async () => {
  const cors_headers = {
    allow_all_origins: true,
    allow_all_methods: true,
    allow_all_headers: true,
  };
  const app = await makeApplication("cors", { cors_headers });
  expect(app.cors_headers).toEqual(cors_headers);
});
