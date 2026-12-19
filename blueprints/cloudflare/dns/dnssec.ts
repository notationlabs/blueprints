// Generated from dnssec.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: ["active", "pending", "disabled", "pending-disabled", "error"],
} as const;

/** The values of `status`. */
export type DnssecStatus = (typeof values.status)[number];

/** The Zone DNSSEC, with the fields of all of its calls. */
export type Dnssec = {
  zone_id: string;
  status?: DnssecStatus;
  algorithm?: string;
  digest?: string;
  digest_algorithm?: string;
  digest_type?: string;
  ds?: string;
  flags?: number;
  key_tag?: number;
  key_type?: string;
  public_key?: string;
  modified_on?: string;
  dnssec_multi_signer?: boolean;
  dnssec_presigned?: boolean;
  dnssec_use_nsec3?: boolean;
};
