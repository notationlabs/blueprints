// Generated from custom-domain.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  minTLS: ["1.0", "1.1", "1.2", "1.3"],
  "status.ownership": [
    "pending",
    "active",
    "deactivated",
    "blocked",
    "error",
    "unknown",
  ],
  "status.ssl": [
    "initializing",
    "pending",
    "active",
    "deactivated",
    "error",
    "unknown",
  ],
} as const;

/** The values of `jurisdiction`. */
export type CustomDomainJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `minTLS`. */
export type CustomDomainMinTLS = (typeof values.minTLS)[number];

/** The values of `status.ownership`. */
export type CustomDomainStatusOwnership =
  (typeof values)["status.ownership"][number];

/** The values of `status.ssl`. */
export type CustomDomainStatusSsl = (typeof values)["status.ssl"][number];

/** The R2 custom domain, with the fields of all of its calls. */
export type CustomDomain = {
  account_id: string;
  bucket_name: string;
  jurisdiction: CustomDomainJurisdiction;
  domain: string;
  zoneId?: string;
  enabled?: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
  zoneName?: string;
  status?: {
    ownership?: CustomDomainStatusOwnership;
    ssl?: CustomDomainStatusSsl;
  };
};
