// Generated from settings.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workflows account settings, with the fields of all of its calls. */
export type Settings = {
  account_id: string;
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
};
