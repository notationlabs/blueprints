// Generated from application-ca.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Short-lived certificate CA of an Access application, with the fields of all of its calls. */
export type ApplicationCa = {
  account_id: string;
  app_id: string;
  id?: string;
  aud?: string;
  public_key?: string;
};
