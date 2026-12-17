// Generated from concurrency-key.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Workflow concurrency key, with the fields of all of its calls. */
export type ConcurrencyKey = {
  account_id: string;
  id: string;
  name?: string;
  limit?: number;
  grouped?: boolean;
  created_on?: string;
  referencing_workflows?: Array<{
    workflow_name?: string;
    version_id?: string;
  }>;
};
