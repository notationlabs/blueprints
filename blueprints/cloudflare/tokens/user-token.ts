// Generated from user-token.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "policies[].effect": ["allow", "deny"],
  status: ["active", "disabled", "expired"],
} as const;

/** The values of `policies[].effect`. */
export type UserTokenPoliciesEffect =
  (typeof values)["policies[].effect"][number];

/** The values of `status`. */
export type UserTokenStatus = (typeof values.status)[number];

/** The User API token, with the fields of all of its calls. */
export type UserToken = {
  id: string;
  name?: string;
  policies?: Array<{
    id?: string;
    effect?: UserTokenPoliciesEffect;
    permission_groups?: Array<{ id?: string; name?: string }>;
    resources?: Record<string, unknown>;
  }>;
  condition?: { request_ip?: { in?: Array<string>; not_in?: Array<string> } };
  expires_on?: string;
  not_before?: string;
  status?: UserTokenStatus;
  value?: string;
  token_prefix?: string;
  token_suffix?: string;
  issued_on?: string;
  modified_on?: string;
  last_used_on?: string;
};
