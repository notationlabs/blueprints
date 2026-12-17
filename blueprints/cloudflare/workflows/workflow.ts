// Generated from workflow.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { jurisdiction: ["eu", "fedramp", "us"] } as const;

/** The values of `jurisdiction`. */
export type WorkflowJurisdiction = (typeof values.jurisdiction)[number];

/** The Cloudflare Workflow, with the fields of all of its calls. */
export type Workflow = {
  account_id: string;
  name: string;
  id?: string;
  script_name?: string;
  class_name?: string;
  jurisdiction?: WorkflowJurisdiction;
  schedules?: Array<{ cron?: string; next_instance?: string }>;
  limits?: { steps?: number };
  concurrency?: { limit?: number };
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
  version_id?: string;
  created_on?: string;
  modified_on?: string;
  triggered_on?: string;
  instances?: Record<string, number>;
  script_deleted?: boolean;
  is_deleted?: number;
  terminator_running?: number;
};
