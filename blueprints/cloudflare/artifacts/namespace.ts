// Generated from namespace.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["unrestricted", "us", "eu", "fedramp"],
} as const;

/** The values of `jurisdiction`. */
export type NamespaceJurisdiction = (typeof values.jurisdiction)[number];

/** The Artifacts namespace, with the fields of all of its calls. */
export type Namespace = {
  account_id: string;
  namespace: string;
  jurisdiction?: NamespaceJurisdiction;
  repo_count?: number;
  created_at?: string;
  updated_at?: string;
};
