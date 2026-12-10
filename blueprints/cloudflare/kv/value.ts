// Generated from value.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers KV key-value pair, with the fields of all of its calls. */
export type Value = {
  account_id: string;
  namespace_id: string;
  key_name: string;
  value?: Uint8Array;
  metadata?: unknown;
  expiration?: number;
  expiration_ttl?: number;
};
