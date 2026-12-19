// Generated from custom-domain.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers custom domain, with the fields of all of its calls. */
export type CustomDomain = {
  account_id: string;
  id: string;
  hostname?: string;
  service?: string;
  zone_id?: string;
  zone_name?: string;
  environment?: string;
  enabled?: boolean;
  previews_enabled?: boolean;
  cert_id?: string;
};
