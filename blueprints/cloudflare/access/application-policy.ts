// Generated from application-policy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  decision: ["allow", "deny", "non_identity", "bypass"],
} as const;

/** The values of `decision`. */
export type ApplicationPolicyDecision = (typeof values.decision)[number];

/** The Policy of one Access application, with the fields of all of its calls. */
export type ApplicationPolicy = {
  account_id: string;
  app_id: string;
  id: string;
  precedence?: number;
  name?: string;
  decision?: ApplicationPolicyDecision;
  include?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  exclude?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  require?: Array<{
    group?: { id?: string };
    any_valid_service_token?: {};
    auth_context?: {
      id?: string;
      ac_id?: string;
      identity_provider_id?: string;
    };
    auth_method?: { auth_method?: string };
    azureAD?: { id?: string; identity_provider_id?: string };
    certificate?: {};
    common_name?: { common_name?: string };
    geo?: { country_code?: string };
    device_posture?: { integration_uid?: string; account_id?: string };
    email_domain?: { domain?: string };
    email_list?: { id?: string };
    email?: { email?: string };
    everyone?: {};
    external_evaluation?: { evaluate_url?: string; keys_url?: string };
    "github-organization"?: {
      name?: string;
      team?: string;
      identity_provider_id?: string;
    };
    gsuite?: { email?: string; identity_provider_id?: string };
    login_method?: { id?: string };
    ip_list?: { id?: string };
    ip?: { ip?: string };
    okta?: { name?: string; identity_provider_id?: string };
    saml?: {
      attribute_name?: string;
      attribute_value?: string;
      identity_provider_id?: string;
    };
    oidc?: {
      claim_name?: string;
      claim_value?: string;
      identity_provider_id?: string;
    };
    service_token?: { token_id?: string };
    service_token_tag?: { key?: string; value?: string };
    linked_app_token?: { app_uid?: string };
    user_risk_score?: { user_risk_score?: Array<string> };
    cloudflare_account_member?: { account_id?: string };
  }>;
  session_duration?: string;
  purpose_justification_required?: boolean;
  purpose_justification_prompt?: string;
  approval_required?: boolean;
  approval_groups?: Array<{
    approvals_needed?: number;
    email_addresses?: Array<string>;
    email_list_uuid?: string;
  }>;
  connection_rules?: {
    ssh?: {
      usernames?: Array<string>;
      allow_email_alias?: boolean;
      capabilities?: {
        shell?: boolean;
        exec?: boolean;
        sftp?: boolean;
        local_port_forwarding?: boolean;
      };
    };
    rdp?: {
      allowed_clipboard_local_to_remote_formats?: Array<string>;
      allowed_clipboard_remote_to_local_formats?: Array<string>;
    };
  };
  isolation_required?: boolean;
  mfa_config?: {
    allowed_authenticators?: Array<string>;
    mfa_disabled?: boolean;
    session_duration?: string;
  };
  policy_resolution_account_id?: string;
  reusable?: boolean;
  uid?: string;
  created_at?: string;
  updated_at?: string;
};
