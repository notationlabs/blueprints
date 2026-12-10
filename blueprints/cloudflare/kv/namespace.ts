// Generated from namespace.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["eu", "fedramp", "us"],
  mode: ["instant"],
} as const;

/** The values of `jurisdiction`. */
export type NamespaceJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `mode`. */
export type NamespaceMode = (typeof values.mode)[number];

/** The Workers KV namespace, with the fields of all of its calls. */
export type Namespace = {
  account_id: string;
  id: string;
  title?: string;
  jurisdiction?: NamespaceJurisdiction;
  mode?: NamespaceMode;
  supports_url_encoding?: boolean;
};
