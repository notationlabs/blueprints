// Generated from zone-dns-settings.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "nameservers.type": [
    "cloudflare.standard",
    "cloudflare.advanced",
    "custom.account",
    "custom.tenant",
    "custom.zone",
    "custom",
  ],
  zone_mode: ["standard", "cdn_only", "dns_only"],
} as const;

/** The values of `nameservers.type`. */
export type ZoneDnsSettingsNameserversType =
  (typeof values)["nameservers.type"][number];

/** The values of `zone_mode`. */
export type ZoneDnsSettingsZoneMode = (typeof values.zone_mode)[number];

/** The Zone DNS settings, with the fields of all of its calls. */
export type ZoneDnsSettings = {
  zone_id: string;
  nameservers?: {
    type?: ZoneDnsSettingsNameserversType;
    ns_set?: number;
    nameserver_set_id?: string;
  };
  ns_ttl?: number;
  soa?: {
    mname?: string;
    rname?: string;
    refresh?: number;
    retry?: number;
    expire?: number;
    min_ttl?: number;
    ttl?: number;
  };
  flatten_all_cnames?: boolean;
  multi_provider?: boolean;
  secondary_overrides?: boolean;
  zone_mode?: ZoneDnsSettingsZoneMode;
  internal_dns?: { reference_zone_id?: string };
};
