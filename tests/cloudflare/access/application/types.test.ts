import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  anyIdentityProvider,
  cleanUp,
  deleteApplications,
  everyone,
  hostname,
  invalid,
  makeApplication,
  makePolicy,
  makeTag,
  refusal,
  track,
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

test("each type stores the identity providers, tags, preflight bypass and OAuth configuration that it takes and ignores the others", async () => {
  const sent = {
    allowed_idps: [await anyIdentityProvider()],
    auto_redirect_to_identity: true,
    tags: [await makeTag()],
    options_preflight_bypass: true,
    oauth_configuration: { enabled: true },
  };
  const {
    options_preflight_bypass: _,
    oauth_configuration: __,
    ...login
  } = sent;
  const taken: Partial<Record<Type, Partial<Input>>> = {
    self_hosted: sent,
    ssh: sent,
    vnc: sent,
    rdp: sent,
    mcp: sent,
    mcp_portal: sent,
    saas: login,
    proxy_endpoint: login,
    bookmark: { tags: sent.tags },
    infrastructure: {},
  };
  expect(Object.keys(taken)).toEqual(Object.keys(stores));
  await deleteApplications();
  for (const [type, members] of Object.entries(taken)) {
    const app = await makeApplication(type, {
      type: type as Type,
      ...stores[type as Type]!.own,
      ...sent,
    });
    expect(app, type).toMatchObject(members);
    for (const name of Object.keys(sent)) {
      if (!(name in members)) expect(app, type).not.toHaveProperty(name);
    }
  }
});

test("target_criteria, saas_app, destinations and self_hosted_domains are ignored by the types that do not take them, except that the types with a login page other than rdp refuse target_criteria", async () => {
  await deleteApplications();
  for (const [type, { own }] of Object.entries(stores)) {
    const make = (input: Partial<Input>) => ({
      type: type as Type,
      ...own,
      ...input,
    });
    if (type !== "rdp" && type !== "infrastructure") {
      const input = make({ target_criteria: [ssh] });
      if (["saas", "proxy_endpoint", "bookmark"].includes(type)) {
        const app = await makeApplication(type, input);
        expect(app, type).not.toHaveProperty("target_criteria");
        await deleteApplications();
      } else {
        expect(await refused(input), type).toEqual(
          invalid(`target contexts are not available for ${type} applications`),
        );
      }
    }
    if (type !== "saas") {
      const app = await makeApplication(type, make({ saas_app: saml }));
      expect(app, type).not.toHaveProperty("saas_app");
      await deleteApplications();
    }
    const uri = hostname("foreign");
    const ignores = {
      destinations: ["saas", "proxy_endpoint", "bookmark", "infrastructure"],
      self_hosted_domains: [
        "mcp",
        "saas",
        "proxy_endpoint",
        "bookmark",
        "infrastructure",
      ],
    };
    for (const [member, value] of [
      ["destinations", [{ type: "public", uri }]],
      ["self_hosted_domains", [uri]],
    ] as const) {
      if (!ignores[member].includes(type)) continue;
      const app = await makeApplication(type, make({ [member]: value }));
      expect(app, `${type} ${member}`).not.toHaveProperty(member);
      await deleteApplications();
    }
  }
});

test("a name is required for saas, bookmark, mcp and proxy_endpoint, and without one the other types are named after their domain, and infrastructure has an empty name", async () => {
  await deleteApplications();
  for (const [type, { own }] of Object.entries(stores)) {
    const request = { account_id, type, ...own } as Input;
    if (["saas", "bookmark", "mcp", "proxy_endpoint"].includes(type)) {
      expect(await refusal(access.createApplication(request)), type).toEqual(
        invalid("name is a required field"),
      );
    } else {
      const app = await access.createApplication(request);
      track.application(app.id);
      expect(app.name, type).toBe(type === "infrastructure" ? "" : app.domain);
    }
  }
});

test("an application can't become a saas one or stop being one, and a saas application can't change between SAML and OIDC", async () => {
  const oidc = {
    auth_type: "oidc" as const,
    redirect_uris: ["https://example.com/callback"],
  };
  const hosted = await makeApplication("fixed");
  const ofSaml = await makeApplication("fixed", {
    type: "saas",
    saas_app: saml,
  });
  const ofOidc = await makeApplication("fixed", {
    type: "saas",
    saas_app: oidc,
  });
  const { client_secret: _, ...readable } = ofOidc.saas_app!;
  const kind = "app_type cannot be changed to or from saas";
  const protocol =
    "saas app authentication type cannot be changed between saml and oidc";
  for (const [app, change, message] of [
    [hosted, { type: "saas", saas_app: oidc }, kind],
    [hosted, { type: "saas", saas_app: saml }, kind],
    [ofSaml, { type: "self_hosted", domain: hostname("fixed") }, kind],
    [ofSaml, { type: "saas", saas_app: oidc }, protocol],
    [ofOidc, { type: "saas", saas_app: saml }, protocol],
  ] as const) {
    const at = { account_id, app_id: app.id };
    expect(
      await refusal(
        access.updateApplication({ ...at, name: app.name, ...change } as never),
      ),
    ).toEqual(invalid(message));
    expect(await access.getApplication(at)).toEqual(
      app === ofOidc ? { ...app, saas_app: readable } : app,
    );
  }
});

test("the other members of an OIDC application are returned as sent, and an unknown grant or scope and a lifetime of seconds are refused", async () => {
  const base = {
    auth_type: "oidc" as const,
    redirect_uris: ["https://example.com/callback"],
  };
  const members = {
    custom_claims: [{ name: "a", scope: "profile", source: { name: "email" } }],
    group_filter_regex: "^a",
    allow_pkce_without_client_secret: true,
    grant_types: ["authorization_code_with_pkce", "hybrid"],
    hybrid_and_implicit_options: {
      return_id_token_from_authorization_endpoint: true,
    },
  };
  const app = await makeApplication("oidc", {
    type: "saas",
    saas_app: { ...base, ...members } as never,
  });
  expect(app.saas_app).toMatchObject(members);
  for (const [member, message] of [
    [
      { grant_types: ["odd"] },
      "grant_types is invalid, supported grants are 'authorization_code, authorization_code_with_pkce, refresh_tokens, hybrid, implicit'",
    ],
    [{ scopes: ["odd"] }, "scopes is invalid, openid is a required scope"],
    [{ access_token_lifetime: "1s" }, "invalid access token lifetime"],
  ] as const) {
    expect(
      await refused({
        type: "saas",
        saas_app: { ...base, ...member } as never,
      }),
    ).toEqual(invalid(message));
  }
});

test("target_criteria takes target_attributes, or include with require and exclude, and not both", async () => {
  const port = { port: 22, protocol: "SSH" as const };
  const rule = {
    include: { tags: { env: ["a"] } },
    require: { target_attributes: { hostname: ["b"] } },
    exclude: { tags: { env: ["c"] } },
  };
  const target_criteria = [{ ...port, ...rule }];
  const app = await makeApplication("criteria", {
    type: "infrastructure",
    target_criteria,
  });
  expect(app.target_criteria).toEqual(target_criteria);
  for (const [criteria, reason] of [
    [
      {},
      "target context must have either top-level target_attributes or an include rule",
    ],
    [
      { require: rule.require },
      "at least one include rule is required when using include, require, or exclude rules",
    ],
    [
      { ...rule, target_attributes: { hostname: ["b"] } },
      "cannot use both top-level target_attributes and include/require/exclude in the same target context",
    ],
  ] as const) {
    expect(
      await refused({
        type: "infrastructure",
        target_criteria: [{ ...port, ...criteria } as never],
      }),
    ).toEqual(invalid("invalid target contexts", [reason]));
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

test("ssh capabilities that are left out of the object are false, and an object without a true one is refused", async () => {
  const own = { type: "infrastructure" as const, target_criteria: [ssh] };
  const policies = (capabilities: object) => [
    {
      name: "ssh",
      decision: "allow" as const,
      include: [{ email: { email: "a@example.com" } }],
      connection_rules: { ssh: { usernames: ["root"], capabilities } },
    },
  ];
  const app = await makeApplication("capabilities", {
    ...own,
    policies: policies({ shell: true }) as never,
  });
  expect(app.policies).toMatchObject([
    {
      connection_rules: {
        ssh: {
          capabilities: {
            shell: true,
            exec: false,
            sftp: false,
            local_port_forwarding: false,
          },
        },
      },
    },
  ]);
  for (const none of [{}, { shell: false }]) {
    expect(
      await refused({ ...own, policies: policies(none) as never }),
    ).toEqual(
      invalid(
        "ssh capabilities must allow at least one of shell, exec, sftp or local_port_forwarding",
      ),
    );
  }
});

test("a bookmark takes any URL as its domain, also one that another application has", async () => {
  const domain = "https://example.com/any?x=1";
  const app = await makeApplication("bookmark", { type: "bookmark", domain });
  expect(app.domain).toBe(domain);
  expect(app).not.toHaveProperty("destinations");
  const again = await makeApplication("bookmark", { type: "bookmark", domain });
  expect(again.id).not.toBe(app.id);
  const hosted = await makeApplication("bookmark");
  const link = { type: "bookmark" as const, domain: hosted.domain };
  expect((await makeApplication("bookmark", link)).domain).toBe(hosted.domain);
});
