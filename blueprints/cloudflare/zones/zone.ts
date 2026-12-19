// Generated from zone.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  type: ["full", "partial", "secondary", "internal"],
  status: ["initializing", "pending", "active", "moved"],
} as const;

/** The values of `type`. */
export type ZoneType = (typeof values.type)[number];

/** The values of `status`. */
export type ZoneStatus = (typeof values.status)[number];

/** The Cloudflare zone, with the fields of all of its calls. */
export type Zone = {
  id: string;
  account?: { id?: string; name?: string };
  name?: string;
  type?: ZoneType;
  paused?: boolean;
  vanity_name_servers?: Array<string>;
  status?: ZoneStatus;
  name_servers?: Array<string>;
  original_name_servers?: Array<string>;
  original_registrar?: string;
  original_dnshost?: string;
  verification_key?: string;
  cname_suffix?: string;
  development_mode?: number;
  meta?: {
    step?: number;
    custom_certificate_quota?: number;
    page_rule_quota?: number;
    phishing_detected?: boolean;
    cdn_only?: boolean;
    dns_only?: boolean;
    foundation_dns?: boolean;
  };
  owner?: { id?: string; type?: string; name?: string };
  tenant?: { id?: string; name?: string };
  tenant_unit?: { id?: string };
  plan?: { id?: string; name?: string; legacy_id?: string };
  created_on?: string;
  modified_on?: string;
  activated_on?: string;
};
