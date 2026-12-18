import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  everyone,
  hostname,
  invalid,
  makeApplication,
  makePolicy,
  refusal,
  unique,
} from "../helpers.ts";

afterAll(cleanUp);

type Input = Parameters<typeof access.createApplication>[0];
type Type = Input["type"];

const ssh = {
  port: 22,
  protocol: "SSH" as const,
  target_attributes: { hostname: ["bp-none"] },
};
const saml = {
  auth_type: "saml" as const,
  sp_entity_id: "bp",
  consumer_service_url: "https://example.com/acs",
};

// The members that each type stores, besides the name and its own ones.
const pages = {
  custom_deny_url: "https://example.com/deny",
  custom_non_identity_deny_url: "https://example.com/other",
};
const hosted = {
  ...pages,
  custom_deny_message: "no",
  logo_url: "https://example.com/logo.png",
  allow_iframe: true,
  cors_headers: {
    allowed_methods: ["GET"],
    allowed_origins: ["https://example.com"],
  },
  eager_redirect_cookie_setting: false,
  enable_binding_cookie: true,
  http_only_cookie_attribute: false,
  path_cookie_attribute: true,
  read_service_tokens_from_header: "Authorization",
  same_site_cookie_attribute: "lax" as const,
  service_auth_401_redirect: true,
  session_duration: "2h",
  skip_interstitial: true,
};
const all = { ...hosted, app_launcher_visible: false, custom_pages: [] };
const launcher = { app_launcher_visible: false, logo_url: all.logo_url };

const stores: Partial<Record<Type, { own: Partial<Input>; members: object }>> =
  {
    self_hosted: {
      own: { domain: hostname("self") },
      members: { ...hosted, ...launcher },
    },
    ssh: {
      own: { domain: hostname("ssh") },
      members: { ...hosted, ...launcher },
    },
    vnc: {
      own: { domain: hostname("vnc") },
      members: { ...hosted, ...launcher },
    },
    rdp: {
      own: {
        domain: hostname("rdp"),
        target_criteria: [{ ...ssh, port: 3389, protocol: "RDP" }],
      },
      members: { ...hosted, ...launcher },
    },
    mcp: {
      own: {
        destinations: [
          { type: "via_mcp_server_portal", mcp_server_id: "bp-none" },
        ],
      },
      members: hosted,
    },
    mcp_portal: { own: { domain: hostname("portal") }, members: hosted },
    saas: {
      own: { saas_app: saml },
      members: {
        ...pages,
        ...launcher,
        custom_deny_message: "no",
        session_duration: "2h",
      },
    },
    proxy_endpoint: {
      own: { domain: "bpacctests.proxy.cloudflare-gateway.com" },
      members: { ...pages, session_duration: "2h" },
    },
    bookmark: { own: { domain: "https://example.com" }, members: launcher },
    infrastructure: {
      own: { target_criteria: [ssh] },
      members: { session_duration: "2h" },
    },
  };

test("each type stores the members that it takes and ignores the others", async () => {
  for (const [type, { own, members }] of Object.entries(stores)) {
    const app = await makeApplication(type, {
      type: type as Type,
      ...own,
      ...all,
    });
    expect(app, type).toMatchObject({ type, ...own, ...members });
    for (const name of Object.keys(all)) {
      if (!(name in members)) expect(app, type).not.toHaveProperty(name);
    }
    expect(await access.getApplication({ account_id, app_id: app.id })).toEqual(
      app,
    );
  }
});

const refused = (input: Partial<Input>) =>
  refusal(
    access.createApplication({
      account_id,
      name: unique("refused"),
      ...input,
    } as Input),
  );

test("a missing or unknown type is refused, and an application of a type that needs saas_app or target_criteria is refused without it", async () => {
  const domain = hostname("badtype");
  const bad = invalid("app type is missing or invalid");
  expect(await refused({ domain })).toEqual(bad);
  expect(await refused({ domain, type: "odd" as never })).toEqual(bad);
  const app = await makeApplication("badtype", { domain });
  expect(
    await refusal(
      access.updateApplication({
        account_id,
        app_id: app.id,
        domain,
      } as never),
    ),
  ).toEqual(bad);
  expect(await refused({ type: "saas" })).toEqual(
    invalid("saas_app is a required field"),
  );
  expect(await refused({ type: "infrastructure" })).toEqual(
    invalid("invalid target contexts", [
      "at least one target context must be defined",
    ]),
  );
  expect(
    await refused({
      type: "infrastructure",
      target_criteria: [{ ...ssh, protocol: "TCP" as never }],
    }),
  ).toEqual(
    invalid("invalid target contexts", [
      "invalid infrastructure protocol. available protocols are SSH",
    ]),
  );
});

test("a SAML application gets its endpoints from Cloudflare, and setup_complete is false until it has an entity ID and a consumer URL", async () => {
  const full = {
    ...saml,
    name_id_format: "email" as const,
    name_id_transform_jsonata: "$x",
    default_relay_state: "https://example.com",
    saml_attribute_transform_jsonata: "$y",
    custom_attributes: [
      {
        name: "a",
        name_format: "urn:oasis:names:tc:SAML:2.0:attrname-format:basic",
        source: { name: "email" },
      },
    ],
  };
  const app = await makeApplication("saml", {
    type: "saas",
    domain: hostname("ignored"),
    saas_app: full,
  });
  expect(app.saas_app).toMatchObject({ ...full, setup_complete: true });
  const { saas_app, aud, domain } = app;
  expect(saas_app!.sso_endpoint).toMatch(
    new RegExp(`^https://[^/]+/cdn-cgi/access/sso/saml/${aud}$`),
  );
  expect(saas_app!.idp_entity_id).toMatch(new RegExp(`^https://[^/]+/${aud}$`));
  expect(saas_app!.public_key).toMatch(/^-----BEGIN CERTIFICATE-----/);
  expect(`https://${domain}`).toBe(saas_app!.sso_endpoint);

  // The same service provider again, without auth_type.
  const { auth_type: _, ...unnamed } = saml;
  const again = await makeApplication("saml", {
    type: "saas",
    saas_app: unnamed,
  });
  expect(again.saas_app).toMatchObject({
    auth_type: "saml",
    name_id_format: "id",
  });

  const empty = await makeApplication("saml", {
    type: "saas",
    saas_app: { auth_type: "saml" },
  });
  expect(empty.saas_app!.setup_complete).toBe(false);
  const updated = await access.updateApplication({
    account_id,
    app_id: empty.id,
    name: empty.name,
    type: "saas",
    saas_app: saml,
  });
  expect(updated.saas_app!.setup_complete).toBe(true);
});

test("an OIDC application returns its client secret only from the POST, and a PUT keeps the client id and does not return the secret", async () => {
  const redirect_uris = ["https://example.com/callback"];
  const app = await makeApplication("oidc", {
    type: "saas",
    saas_app: { auth_type: "oidc", redirect_uris },
  });
  const { client_secret, ...rest } = app.saas_app!;
  expect(typeof client_secret).toBe("string");
  expect(client_secret!.length).toBe(64);
  expect(rest).toMatchObject({
    client_id: app.aud,
    redirect_uris,
    setup_complete: true,
    grant_types: ["authorization_code"],
    scopes: ["openid", "email", "profile", "groups"],
    access_token_lifetime: "5m",
  });
  const at = { account_id, app_id: app.id };
  const read = await access.getApplication(at);
  expect(read.saas_app).toEqual(rest);

  const changed = {
    auth_type: "oidc" as const,
    redirect_uris,
    grant_types: ["authorization_code", "refresh_tokens"],
    refresh_token_options: { lifetime: "1d" },
    scopes: ["openid"],
    access_token_lifetime: "10m",
    app_launcher_url: "https://example.com",
  };
  const updated = await access.updateApplication({
    ...at,
    name: app.name,
    type: "saas",
    saas_app: changed,
  });
  expect(updated.saas_app).toMatchObject({ ...changed, client_id: app.aud });
  expect(updated.saas_app).not.toHaveProperty("client_secret");
  const { result } = await access.listApplications({ account_id });
  expect(result.find((a) => a.id === app.id)!.saas_app).not.toHaveProperty(
    "client_secret",
  );

  const empty = await makeApplication("oidc", {
    type: "saas",
    saas_app: { auth_type: "oidc" },
  });
  expect(empty.saas_app!.setup_complete).toBe(false);
});

test("an infrastructure application takes only its own allow policies with connection rules, and refuses the rule everyone, links and make_reusable", async () => {
  const include = [{ email: { email: "a@example.com" } }];
  const connection_rules = { ssh: { usernames: ["root"] } };
  const policy = { name: "ssh", decision: "allow" as const, include };
  const own = { type: "infrastructure" as const, target_criteria: [ssh] };
  const app = await makeApplication("infra", {
    ...own,
    policies: [{ ...policy, connection_rules }],
  });
  expect(app.policies).toMatchObject([
    {
      include,
      reusable: false,
      connection_rules: {
        ssh: { usernames: ["root"], allow_email_alias: false },
      },
    },
  ]);
  expect(app).not.toHaveProperty("domain");
  const reusable = await makePolicy("infra");
  for (const [entry, reason] of [
    [
      policy,
      "'connection_rules' are required for policies of infrastructure applications",
    ],
    [
      { ...policy, connection_rules, decision: "deny" as const },
      "infrastructure apps only support policies with 'allow' decision",
    ],
    [
      { ...policy, connection_rules, include: everyone },
      "rule type 'everyone' not supported by infrastructure apps",
    ],
    [{ id: reusable.id }, "infrastructure apps do not support reusable policy"],
  ] as const) {
    expect(await refused({ ...own, policies: [entry as never] })).toEqual(
      invalid("invalid policy at index 0", [reason]),
    );
  }
  expect(
    await refusal(
      access.makeApplicationPolicyReusable({
        account_id,
        app_id: app.id,
        policy_id: app.policies![0]!.id!,
      }),
    ),
  ).toMatchObject({ status: 400, code: 12130 });
});

test("a bookmark takes any URL as its domain", async () => {
  const domain = "https://example.com/any?x=1";
  const app = await makeApplication("bookmark", { type: "bookmark", domain });
  expect(app.domain).toBe(domain);
  expect(app).not.toHaveProperty("destinations");
});
