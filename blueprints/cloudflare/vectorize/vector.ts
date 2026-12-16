// Generated from vector.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Vectorize vector, with the fields of all of its calls. */
export type Vector = {
  account_id: string;
  index_name: string;
  id: string;
  values?: Array<number>;
  namespace?: string;
  metadata?: Record<string, unknown>;
};
