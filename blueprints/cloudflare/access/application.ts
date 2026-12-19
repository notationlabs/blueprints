// Generated from application.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  type: [
    "self_hosted",
    "saas",
    "ssh",
    "vnc",
    "rdp",
    "infrastructure",
    "mcp",
    "mcp_portal",
    "proxy_endpoint",
    "bookmark",
    "end_user",
    "app_launcher",
    "warp",
    "biso",
    "dash_sso",
  ],
  "destinations[].type": [
    "public",
    "private",
    "worker",
    "preview_worker",
    "all_workers",
    "all_preview_workers",
    "via_mcp_server_portal",
  ],
  "destinations[].l4_protocol": ["tcp", "udp"],
  "destinations[].overrides[].behavior": ["public"],
  "policies[].decision": ["allow", "deny", "non_identity", "bypass"],
  same_site_cookie_attribute: ["strict", "lax", "none"],
  "target_criteria[].protocol": ["SSH", "RDP"],
  "saas_app.auth_type": ["saml", "oidc"],
  "saas_app.name_id_format": ["id", "email"],
  assertion_alg: ["RS256", "ML-DSA-44"],
} as const;

/** The values of `type`. */
export type ApplicationType = (typeof values.type)[number];

/** The values of `destinations[].type`. */
export type ApplicationDestinationsType =
  (typeof values)["destinations[].type"][number];

/** The values of `destinations[].l4_protocol`. */
export type ApplicationDestinationsL4Protocol =
  (typeof values)["destinations[].l4_protocol"][number];

/** The values of `destinations[].overrides[].behavior`. */
export type ApplicationDestinationsOverridesBehavior =
  (typeof values)["destinations[].overrides[].behavior"][number];

/** The values of `policies[].decision`. */
export type ApplicationPoliciesDecision =
  (typeof values)["policies[].decision"][number];

/** The values of `same_site_cookie_attribute`. */
export type ApplicationSameSiteCookieAttribute =
  (typeof values.same_site_cookie_attribute)[number];

/** The values of `target_criteria[].protocol`. */
export type ApplicationTargetCriteriaProtocol =
  (typeof values)["target_criteria[].protocol"][number];

/** The values of `saas_app.auth_type`. */
export type ApplicationSaasAppAuthType =
  (typeof values)["saas_app.auth_type"][number];

/** The values of `saas_app.name_id_format`. */
export type ApplicationSaasAppNameIdFormat =
  (typeof values)["saas_app.name_id_format"][number];

/** The values of `assertion_alg`. */
export type ApplicationAssertionAlg = (typeof values.assertion_alg)[number];

/** The Access application, with the fields of all of its calls. */
export type Application = {
  account_id: string;
  id: string;
  uid?: string;
  aud?: string;
  name?: string;
  type?: ApplicationType;
  domain?: string;
  destinations?: Array<{
    type?: ApplicationDestinationsType;
    uri?: string;
    hostname?: string;
    cidr?: string;
    port_range?: string;
    l4_protocol?: ApplicationDestinationsL4Protocol;
    vnet_id?: string;
    worker_id?: string;
    mcp_server_id?: string;
    overrides?: Array<{
      path_pattern?: string;
      behavior?: ApplicationDestinationsOverridesBehavior;
    }>;
  }>;
  self_hosted_domains?: Array<string>;
  policies?: Array<{
    id?: string;
    precedence?: number;
    name?: string;
    decision?: ApplicationPoliciesDecision;
    include?: Array<unknown>;
    exclude?: Array<unknown>;
    require?: Array<unknown>;
    session_duration?: string;
    connection_rules?: unknown;
    purpose_justification_required?: boolean;
    purpose_justification_prompt?: string;
    approval_required?: boolean;
    approval_groups?: Array<unknown>;
    isolation_required?: boolean;
    mfa_config?: unknown;
    policy_resolution_account_id?: string;
    reusable?: boolean;
    uid?: string;
    created_at?: string;
    updated_at?: string;
  }>;
  session_duration?: string;
  allowed_idps?: Array<string>;
  auto_redirect_to_identity?: boolean;
  tags?: Array<string>;
  app_launcher_visible?: boolean;
  logo_url?: string;
  custom_deny_message?: string;
  custom_deny_url?: string;
  custom_non_identity_deny_url?: string;
  custom_pages?: Array<string>;
  cors_headers?: {
    allowed_origins?: Array<string>;
    allowed_methods?: Array<string>;
    allowed_headers?: Array<string>;
    allow_all_origins?: boolean;
    allow_all_methods?: boolean;
    allow_all_headers?: boolean;
    allow_credentials?: boolean;
    max_age?: number;
  };
  options_preflight_bypass?: boolean;
  service_auth_401_redirect?: boolean;
  read_service_tokens_from_header?: string;
  enable_binding_cookie?: boolean;
  http_only_cookie_attribute?: boolean;
  same_site_cookie_attribute?: ApplicationSameSiteCookieAttribute;
  path_cookie_attribute?: boolean;
  eager_redirect_cookie_setting?: boolean;
  allow_iframe?: boolean;
  skip_interstitial?: boolean;
  oauth_configuration?: {
    enabled?: boolean;
    dynamic_client_registration?: {
      enabled?: boolean;
      allow_any_on_localhost?: boolean;
      allow_any_on_loopback?: boolean;
      allowed_uris?: Array<string>;
    };
    grant?: { access_token_lifetime?: string; session_duration?: string };
    device_authorization?: { enabled?: boolean };
  };
  target_criteria?: Array<{
    port?: number;
    protocol?: ApplicationTargetCriteriaProtocol;
    target_attributes?: Record<string, unknown>;
    include?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    require?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
    exclude?: {
      target_attributes?: Record<string, unknown>;
      tags?: Record<string, unknown>;
    };
  }>;
  saas_app?: {
    auth_type?: ApplicationSaasAppAuthType;
    sp_entity_id?: string;
    consumer_service_url?: string;
    name_id_format?: ApplicationSaasAppNameIdFormat;
    default_relay_state?: string;
    name_id_transform_jsonata?: string;
    saml_attribute_transform_jsonata?: string;
    custom_attributes?: Array<unknown>;
    redirect_uris?: Array<string>;
    grant_types?: Array<string>;
    scopes?: Array<string>;
    app_launcher_url?: string;
    access_token_lifetime?: string;
    refresh_token_options?: { lifetime?: string };
    custom_claims?: Array<unknown>;
    group_filter_regex?: string;
    allow_pkce_without_client_secret?: boolean;
    hybrid_and_implicit_options?: unknown;
    client_id?: string;
    client_secret?: string;
    sso_endpoint?: string;
    idp_entity_id?: string;
    public_key?: string;
    setup_complete?: boolean;
    created_at?: string;
    updated_at?: string;
  };
  scim_config?: {
    enabled?: boolean;
    remote_uri?: string;
    idp_uid?: string;
    deactivate_on_delete?: boolean;
    authentication?: unknown;
    mappings?: Array<unknown>;
  };
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  allow_authenticate_via_warp?: boolean;
  assertion_alg?: ApplicationAssertionAlg;
  use_clientless_isolation_app_launcher_url?: boolean;
  created_at?: string;
  updated_at?: string;
};
