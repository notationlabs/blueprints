// Generated from managed-domain.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
} as const;

/** The values of `jurisdiction`. */
export type ManagedDomainJurisdiction = (typeof values.jurisdiction)[number];

/** The R2 managed r2.dev domain, with the fields of all of its calls. */
export type ManagedDomain = {
  account_id: string;
  bucket_name: string;
  jurisdiction: ManagedDomainJurisdiction;
  enabled?: boolean;
  domain?: string;
  bucketId?: string;
};
