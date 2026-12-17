// Generated from instance.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  location_hint: [
    "wnam",
    "weur",
    "enam",
    "eeur",
    "apac",
    "apac-ne",
    "apac-se",
    "oc",
    "sam",
    "afr",
    "me",
  ],
  status: [
    "queued",
    "running",
    "paused",
    "errored",
    "terminated",
    "complete",
    "waitingForPause",
    "waiting",
    "rollingBack",
  ],
  "trigger.source": ["unknown", "api", "binding", "event", "cron"],
  "rollback.outcome": ["complete", "failed"],
  "steps[].type": ["step", "rollback", "sleep", "termination", "waitForEvent"],
  "steps[].config.retries.backoff": ["constant", "linear", "exponential"],
  "steps[].config.sensitive": ["output"],
} as const;

/** The values of `location_hint`. */
export type InstanceLocationHint = (typeof values.location_hint)[number];

/** The values of `status`. */
export type InstanceStatus = (typeof values.status)[number];

/** The values of `trigger.source`. */
export type InstanceTriggerSource = (typeof values)["trigger.source"][number];

/** The values of `rollback.outcome`. */
export type InstanceRollbackOutcome =
  (typeof values)["rollback.outcome"][number];

/** The values of `steps[].type`. */
export type InstanceStepsType = (typeof values)["steps[].type"][number];

/** The values of `steps[].config.retries.backoff`. */
export type InstanceStepsConfigRetriesBackoff =
  (typeof values)["steps[].config.retries.backoff"][number];

/** The values of `steps[].config.sensitive`. */
export type InstanceStepsConfigSensitive =
  (typeof values)["steps[].config.sensitive"][number];

/** The Workflow instance, with the fields of all of its calls. */
export type Instance = {
  account_id: string;
  workflow_name: string;
  id: string;
  params?: unknown;
  instance_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
  location_hint?: InstanceLocationHint;
  workflow_id?: string;
  version_id?: string;
  status?: InstanceStatus;
  trigger?: {
    source?: InstanceTriggerSource;
    event?: { source?: Record<string, unknown>; type?: string };
  };
  created_on?: string;
  modified_on?: string;
  started_on?: string;
  ended_on?: string;
  queued?: string;
  start?: string;
  end?: string;
  success?: boolean;
  error?: { name?: string; message?: string };
  output?: unknown;
  rollback?: {
    outcome?: InstanceRollbackOutcome;
    error?: { name?: string; message?: string };
  };
  schedule?: { cron?: string; scheduledTime?: number };
  step_count?: number;
  steps?: Array<{
    type?: InstanceStepsType;
    name?: string;
    start?: string;
    end?: string;
    success?: boolean;
    attempts?: Array<{
      start?: string;
      end?: string;
      success?: boolean;
      error?: { name?: string; message?: string };
    }>;
    config?: {
      retries?: {
        limit?: number;
        delay?: unknown;
        backoff?: InstanceStepsConfigRetriesBackoff;
      };
      timeout?: unknown;
      sensitive?: InstanceStepsConfigSensitive;
    };
    output?: string;
    finished?: boolean;
    event_type?: string;
    error?: { name?: string; message?: string };
    trigger?: { source?: string };
  }>;
};
