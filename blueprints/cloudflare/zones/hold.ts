// Generated from hold.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Zone hold, with the fields of all of its calls. */
export type Hold = {
  zone_id: string;
  hold?: boolean;
  hold_after?: string;
  include_subdomains?: boolean;
};
