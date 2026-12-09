// Generated from secret.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  scopes: [
    "workers",
    "ai_gateway",
    "dex",
    "access",
    "containers",
    "websearch",
    "agents",
  ],
  status: ["pending", "active", "deleted"],
} as const;

/** The values of `scopes`. */
export type SecretScopes = (typeof values.scopes)[number];

/** The values of `status`. */
export type SecretStatus = (typeof values.status)[number];

/** The Secrets Store secret, with the fields of all of its calls. */
export type Secret = {
  account_id: string;
  store_id: string;
  id: string;
  name?: string;
  value?: string;
  comment?: string;
  scopes?: Array<SecretScopes>;
  status?: SecretStatus;
  created?: string;
  modified?: string;
};
