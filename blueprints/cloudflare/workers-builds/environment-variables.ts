// Generated from environment-variables.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workers Builds environment variables of a trigger, with the fields of all of its calls. */
export type EnvironmentVariables = {
  account_id: string;
  trigger_uuid: string;
  variables?: Record<
    string,
    { value?: string; is_secret?: boolean; created_on?: string }
  >;
};
