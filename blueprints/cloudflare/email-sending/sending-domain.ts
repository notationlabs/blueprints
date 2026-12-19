// Generated from sending-domain.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Email sending domain, with the fields of all of its calls. */
export type SendingDomain = {
  zone_id: string;
  tag: string;
  name?: string;
  enabled?: boolean;
  preview_enabled?: boolean;
  drop_suppressed_recipients?: boolean;
  return_path_domain?: string;
  dkim_selector?: string;
  created?: string;
  modified?: string;
};
