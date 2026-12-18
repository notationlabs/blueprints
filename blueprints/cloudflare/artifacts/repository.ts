// Generated from repository.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { status: ["ready", "importing", "forking"] } as const;

/** The values of `status`. */
export type RepositoryStatus = (typeof values.status)[number];

/** The Artifacts repository, with the fields of all of its calls. */
export type Repository = {
  account_id: string;
  namespace: string;
  name: string;
  id?: string;
  description?: string;
  default_branch?: string;
  read_only?: boolean;
  source?: string;
  remote?: string;
  token?: string;
  created_at?: string;
  updated_at?: string;
  last_push_at?: string;
  status?: RepositoryStatus;
};
