// Generated from token.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  scope: ["read", "write"],
  state: ["active", "expired", "revoked"],
} as const;

/** The values of `scope`. */
export type TokenScope = (typeof values.scope)[number];

/** The values of `state`. */
export type TokenState = (typeof values.state)[number];

/** The Artifacts repository token, with the fields of all of its calls. */
export type Token = {
  account_id: string;
  namespace: string;
  repo?: string;
  scope?: TokenScope;
  ttl?: number;
  id: string;
  plaintext?: string;
  state?: TokenState;
  created_at?: string;
  expires_at?: string;
};
