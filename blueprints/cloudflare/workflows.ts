// Generated from the blueprints of cloudflare/workflows by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import {
  CloudflareClient,
  answerMethod,
  method,
  pagedMethod,
} from "./client.ts";
import type * as instance from "./workflows/instance.ts";
import type * as scriptTriggers from "./workflows/script-triggers.ts";
import type * as version from "./workflows/version.ts";
import type * as workflow from "./workflows/workflow.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createConcurrencyKey: [
    { kind: "refused", status: 409 },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "not found",
      code: "10700",
      status: 404,
      message: "workflows.api.error.concurrency_key.not_found",
    },
    {
      kind: "permission",
      code: "10800",
      status: 403,
      message: "workflows.api.error.user.feature_disabled",
    },
  ],
  getConcurrencyKey: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "not found",
      code: "10700",
      status: 404,
      message: "workflows.api.error.concurrency_key.not_found",
    },
    {
      kind: "permission",
      code: "10800",
      status: 403,
      message: "workflows.api.error.user.feature_disabled",
    },
  ],
  listConcurrencyKeys: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "not found",
      code: "10700",
      status: 404,
      message: "workflows.api.error.concurrency_key.not_found",
    },
    {
      kind: "permission",
      code: "10800",
      status: 403,
      message: "workflows.api.error.user.feature_disabled",
    },
  ],
  updateConcurrencyKey: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "not found",
      code: "10700",
      status: 404,
      message: "workflows.api.error.concurrency_key.not_found",
    },
    {
      kind: "permission",
      code: "10800",
      status: 403,
      message: "workflows.api.error.user.feature_disabled",
    },
  ],
  deleteConcurrencyKey: [
    { kind: "refused", status: 409 },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "not found",
      code: "10700",
      status: 404,
      message: "workflows.api.error.concurrency_key.not_found",
    },
    {
      kind: "permission",
      code: "10800",
      status: 403,
      message: "workflows.api.error.user.feature_disabled",
    },
  ],
  createInstance: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10404",
      status: 400,
      message: "workflows.api.error.instance.invalid_id",
    },
    {
      kind: "already exists",
      code: "10405",
      status: 400,
      message: "workflows.api.error.instance.already_exists",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  createInstances: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10404",
      status: 400,
      message: "workflows.api.error.instance.invalid_id",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  listInstances: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  getInstance: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  getInstanceStep: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "not found",
      code: "10410",
      status: 404,
      message: "workflows.api.error.instance.step_not_found",
    },
    { kind: "unknown", status: 500 },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  createSubscriptionToken: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  sendEvent: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "refused",
      code: "10407",
      status: 400,
      message: "workflows.api.error.instance.in_finite_state",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  changeInstanceStatus: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "refused",
      code: "10401",
      status: 409,
      message: "workflows.api.error.instance.cannot_terminate",
    },
    {
      kind: "refused",
      code: "10403",
      status: 409,
      message: "workflows.api.error.instance.cannot_resume",
    },
    { kind: "refused", status: 409 },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  terminateInstances: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  getTerminationStatus: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  deleteInstance: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "not found",
      code: "10400",
      status: 404,
      message: "workflows.api.error.instance.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  deleteInstances: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
    { kind: "retry", status: 429 },
  ],
  getScriptTriggers: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  replaceScriptTriggers: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  addScriptTriggers: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  deleteScriptTriggers: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  getSettings: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  updateSettings: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  listVersions: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  getVersion: [
    {
      kind: "not found",
      code: "10300",
      status: 404,
      message: "workflows.api.error.version.not_found",
    },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  getVersionDag: [
    {
      kind: "not found",
      code: "10300",
      status: 404,
      message: "workflows.api.error.version.not_found",
    },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  getVersionGraph: [
    {
      kind: "not found",
      code: "10300",
      status: 404,
      message: "workflows.api.error.version.not_found",
    },
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
  ],
  putWorkflow: [
    {
      kind: "refused",
      code: "10209",
      status: 409,
      message: "workflows.api.error.workflow.jurisdiction_immutable",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
  ],
  getWorkflow: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    { kind: "refused", status: 400 },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
  ],
  listWorkflows: [
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
  ],
  deleteWorkflow: [
    {
      kind: "not found",
      code: "10200",
      status: 404,
      message: "workflows.api.error.workflow.not_found",
    },
    {
      kind: "invalid input",
      code: "10002",
      status: 400,
      message: "workflows.api.error.body",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "workflows.api.error.internal_server",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createConcurrencyKey`. */
export type CreateConcurrencyKeyInput = {
  account_id: string;
  name: string;
  limit: number;
  grouped?: boolean;
};

/** What the method `createConcurrencyKey` returns. */
export type CreateConcurrencyKeyOutput = {
  id: string;
  name: string;
  limit: number;
  grouped?: boolean;
  created_on: string;
};

/** The input of the method `getConcurrencyKey`. */
export type GetConcurrencyKeyInput = { account_id: string; key_id: string };

/** What the method `getConcurrencyKey` returns. */
export type GetConcurrencyKeyOutput = {
  id: string;
  name: string;
  limit: number;
  grouped?: boolean;
  created_on: string;
  referencing_workflows: Array<{ workflow_name: string; version_id: string }>;
};

/** The input of the method `listConcurrencyKeys`. */
export type ListConcurrencyKeysInput = {
  account_id: string;
  page?: number;
  per_page?: number;
};

/** What the method `listConcurrencyKeys` returns. */
export type ListConcurrencyKeysOutput = {
  result: Array<{
    id: string;
    name: string;
    limit: number;
    grouped?: boolean;
    created_on: string;
  }>;
  result_info: {
    count: number;
    page: number;
    per_page: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `updateConcurrencyKey`. */
export type UpdateConcurrencyKeyInput = {
  account_id: string;
  key_id: string;
  limit: number;
};

/** What the method `updateConcurrencyKey` returns. */
export type UpdateConcurrencyKeyOutput = {
  id: string;
  name: string;
  limit: number;
  grouped?: boolean;
  created_on: string;
};

/** The input of the method `deleteConcurrencyKey`. */
export type DeleteConcurrencyKeyInput = { account_id: string; key_id: string };

/** What the method `deleteConcurrencyKey` returns. */
export type DeleteConcurrencyKeyOutput = {
  status: "ok";
  success: boolean | null;
};

/** The input of the method `createInstance`. */
export type CreateInstanceInput = {
  account_id: string;
  workflow_name: string;
  instance_id?: string;
  params?: unknown;
  instance_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
  location_hint?: instance.InstanceLocationHint;
};

/** What the method `createInstance` returns. */
export type CreateInstanceOutput = {
  id: string;
  version_id: string;
  workflow_id: string;
  status: instance.InstanceStatus;
  trigger_source?: "unknown" | "api" | "binding" | "event" | "cron";
};

/** The input of the method `createInstances`. */
export type CreateInstancesInput = {
  account_id: string;
  workflow_name: string;
  body: Array<{
    instance_id?: string;
    params?: unknown;
    instance_retention?: {
      success_retention?: unknown;
      error_retention?: unknown;
    };
    location_hint?: instance.InstanceLocationHint;
  }>;
};

/** What the method `createInstances` returns. */
export type CreateInstancesOutput = Array<{
  id: string;
  version_id: string;
  workflow_id: string;
  status: instance.InstanceStatus;
  trigger_source?: "unknown" | "api" | "binding" | "event" | "cron";
}>;

/** The input of the method `listInstances`. */
export type ListInstancesInput = {
  account_id: string;
  workflow_name: string;
  cursor?: string;
  direction?: "asc" | "desc";
  page?: number;
  per_page?: number;
  status?:
    | "queued"
    | "running"
    | "paused"
    | "errored"
    | "terminated"
    | "complete"
    | "waitingForPause"
    | "waiting"
    | "rollingBack";
  date_start?: string;
  date_end?: string;
};

/** What the method `listInstances` returns. */
export type ListInstancesOutput = {
  result: Array<{
    id: string;
    version_id: string;
    workflow_id: string;
    status: instance.InstanceStatus;
    trigger?: {
      source: instance.InstanceTriggerSource;
      event?: { source: Record<string, unknown>; type: string };
    };
    created_on: string;
    modified_on: string;
    trigger_source?: "unknown" | "api" | "binding" | "event" | "cron";
    started_on: string | null;
    ended_on: string | null;
  }>;
  result_info: {
    count: number;
    total_count: number;
    per_page: number;
    cursor?: string;
  };
};

/** The input of the method `getInstance`. */
export type GetInstanceInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
  simple?: "true" | "false";
  order?: "asc" | "desc";
};

/** What the method `getInstance` returns. */
export type GetInstanceOutput = {
  versionId: string;
  params?: unknown | null;
  trigger: {
    source: instance.InstanceTriggerSource;
    event?: { source: Record<string, unknown>; type: string };
  };
  queued: string;
  status: instance.InstanceStatus;
  schedule?: { cron: string; scheduledTime: number };
  step_count: number;
  start: string | null;
  end: string | null;
  success: boolean | null;
  error: { name: string; message: string } | null;
  output?: unknown | null;
  rollback: {
    outcome: instance.InstanceRollbackOutcome;
    error: { name: string; message: string } | null;
  } | null;
  steps: Array<{
    type: instance.InstanceStepsType;
    name?: string;
    start?: string;
    config?: {
      retries: {
        limit: number;
        delay: unknown;
        backoff?: instance.InstanceStepsConfigRetriesBackoff;
      };
      timeout: unknown;
      sensitive?: instance.InstanceStepsConfigSensitive;
    };
    finished?: boolean;
    event_type?: string;
    trigger?: { source: string };
    attempts?: Array<{
      start: string;
      end: string | null;
      success: boolean | null;
      error: { name: string; message: string } | null;
    }>;
    end?: string | null;
    success?: boolean | null;
    error?: { name: string; message: string } | null;
    output?: string | null;
  }>;
};

/** The input of the method `getInstanceStep`. */
export type GetInstanceStepInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
  name: string;
  type: "step" | "waitForEvent";
  attempt?: number;
};

/** What the method `getInstanceStep` returns. */
export type GetInstanceStepOutput =
  | { body: Uint8Array }
  | {
      status:
        | "queued"
        | "running"
        | "paused"
        | "errored"
        | "terminated"
        | "complete"
        | "waitingForPause"
        | "waiting"
        | "rollingBack";
      error: { name: string; message: string } | null;
      output?: unknown | null;
      event_type?: string;
    };

/** The input of the method `createSubscriptionToken`. */
export type CreateSubscriptionTokenInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
};

/** What the method `createSubscriptionToken` returns. */
export type CreateSubscriptionTokenOutput = {
  token: string;
  websocketUrl: string;
};

/** The input of the method `sendEvent`. */
export type SendEventInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
  event_type: string;
  body: unknown;
};

/** What the method `sendEvent` returns. */
export type SendEventOutput = { instanceId: string; timestamp: string };

/** The input of the method `changeInstanceStatus`. */
export type ChangeInstanceStatusInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
  status: "pause" | "resume" | "terminate" | "restart";
  rollback?: boolean;
  from?: {
    name: string;
    type?: "do" | "sleep" | "waitForEvent";
    count?: number;
  };
};

/** What the method `changeInstanceStatus` returns. */
export type ChangeInstanceStatusOutput = {
  status: instance.InstanceStatus;
  timestamp: string;
};

/** The input of the method `terminateInstances`. */
export type TerminateInstancesInput = {
  account_id: string;
  workflow_name: string;
  body: Array<string>;
};

/** What the method `terminateInstances` returns. */
export type TerminateInstancesOutput = {
  status: "ok" | "already_running";
  instancesTerminated: number;
};

/** The input of the method `getTerminationStatus`. */
export type GetTerminationStatusInput = {
  account_id: string;
  workflow_name: string;
};

/** What the method `getTerminationStatus` returns. */
export type GetTerminationStatusOutput = { status: "running" | "not_running" };

/** The input of the method `deleteInstance`. */
export type DeleteInstanceInput = {
  account_id: string;
  workflow_name: string;
  instance_id: string;
};

/** What the method `deleteInstance` returns. */
export type DeleteInstanceOutput = { instanceId: string; timestamp: string };

/** The input of the method `deleteInstances`. */
export type DeleteInstancesInput = {
  account_id: string;
  workflow_name: string;
  instances: Array<string>;
};

/** What the method `deleteInstances` returns. */
export type DeleteInstancesOutput = {
  deleted: Array<{ id: string }>;
  errors: Array<{ id: string; code: number; message: string }>;
};

/** The input of the method `getScriptTriggers`. */
export type GetScriptTriggersInput = {
  account_id: string;
  script_name: string;
};

/** What the method `getScriptTriggers` returns. */
export type GetScriptTriggersOutput = {
  script_name: string;
  triggers: Array<{
    type: string;
    filter?: Record<string, unknown>;
    targets: Array<{
      type: scriptTriggers.ScriptTriggersTriggersTargetsType;
      script_name: string;
      workflow_name: string;
    }>;
  }>;
};

/** The input of the method `replaceScriptTriggers`. */
export type ReplaceScriptTriggersInput = {
  account_id: string;
  script_name: string;
  body: Array<{
    type: string;
    filter?: Record<string, unknown>;
    targets: Array<{
      type: scriptTriggers.ScriptTriggersTriggersTargetsType;
      script_name: string;
      workflow_name: string;
    }>;
  }>;
};

/** What the method `replaceScriptTriggers` returns. */
export type ReplaceScriptTriggersOutput = {
  script_name: string;
  triggers: Array<{
    type: string;
    filter?: Record<string, unknown>;
    targets: Array<{
      type: scriptTriggers.ScriptTriggersTriggersTargetsType;
      script_name: string;
      workflow_name: string;
    }>;
  }>;
};

/** The input of the method `addScriptTriggers`. */
export type AddScriptTriggersInput = {
  account_id: string;
  script_name: string;
  body: Array<{
    type: string;
    filter?: Record<string, unknown>;
    targets: Array<{
      type: scriptTriggers.ScriptTriggersTriggersTargetsType;
      script_name: string;
      workflow_name: string;
    }>;
  }>;
};

/** What the method `addScriptTriggers` returns. */
export type AddScriptTriggersOutput = {
  script_name: string;
  triggers: Array<{
    type: string;
    filter?: Record<string, unknown>;
    targets: Array<{
      type: scriptTriggers.ScriptTriggersTriggersTargetsType;
      script_name: string;
      workflow_name: string;
    }>;
  }>;
};

/** The input of the method `deleteScriptTriggers`. */
export type DeleteScriptTriggersInput = {
  account_id: string;
  script_name: string;
};

/** What the method `deleteScriptTriggers` returns. */
export type DeleteScriptTriggersOutput = { deleted: number };

/** The input of the method `getSettings`. */
export type GetSettingsInput = { account_id: string };

/** What the method `getSettings` returns. */
export type GetSettingsOutput = {
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
};

/** The input of the method `updateSettings`. */
export type UpdateSettingsInput = {
  account_id: string;
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
};

/** What the method `updateSettings` returns. */
export type UpdateSettingsOutput = {
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
};

/** The input of the method `listVersions`. */
export type ListVersionsInput = {
  account_id: string;
  workflow_name: string;
  page?: number;
  per_page?: number;
};

/** What the method `listVersions` returns. */
export type ListVersionsOutput = {
  result: Array<{
    id: string;
    workflow_id: string;
    class_name: string;
    created_on: string;
    modified_on: string;
    has_dag: boolean;
    language: version.VersionLanguage;
    limits: { steps: number };
    concurrency?: { limit: number };
    default_retention: { success_retention: number; error_retention: number };
  }>;
  result_info: {
    count: number;
    page: number;
    per_page: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `getVersion`. */
export type GetVersionInput = {
  account_id: string;
  workflow_name: string;
  version_id: string;
};

/** What the method `getVersion` returns. */
export type GetVersionOutput = {
  id: string;
  workflow_id: string;
  class_name: string;
  created_on: string;
  modified_on: string;
  has_dag: boolean;
  language: version.VersionLanguage;
  limits: { steps: number };
  concurrency?: { limit: number };
  default_retention: { success_retention: number; error_retention: number };
};

/** The input of the method `getVersionDag`. */
export type GetVersionDagInput = {
  account_id: string;
  workflow_name: string;
  version_id: string;
};

/** What the method `getVersionDag` returns. */
export type GetVersionDagOutput = {
  id: string;
  workflow_id: string;
  class_name: string;
  created_on: string;
  modified_on: string;
  dag: unknown | null;
};

/** The input of the method `getVersionGraph`. */
export type GetVersionGraphInput = {
  account_id: string;
  workflow_name: string;
  version_id: string;
};

/** What the method `getVersionGraph` returns. */
export type GetVersionGraphOutput = {
  id: string;
  workflow_id: string;
  class_name: string;
  created_on: string;
  modified_on: string;
  graph: {
    version: number;
    workflow: {
      class_name: string;
      functions?: Record<
        string,
        {
          type: version.VersionGraphWorkflowFunctionsType;
          name: string;
          nodes: Array<unknown>;
        }
      >;
      payload?: {
        type: version.VersionGraphWorkflowPayloadType;
        fields?: Record<string, unknown>;
      };
      nodes: Array<{
        type: version.VersionGraphWorkflowNodesType;
        name?: string;
        starts?: number;
        resolves?: number;
        duration?: unknown;
        timestamp?: string;
        config?: {
          retries: {
            backoff: version.VersionGraphWorkflowNodesConfigRetriesBackoff;
            delay: unknown;
            limit: number;
          };
          timeout: unknown;
        };
        options?: {
          event_type?: string;
          timeout?: unknown;
          allow_failure?: boolean | null;
          command?: string | null;
          image?: string | null;
          instance_size?: string | null;
          outputs?: Array<string>;
          cache?: {
            mode: version.VersionGraphWorkflowNodesOptionsCacheMode;
            key?: string | null;
          } | null;
        } | null;
        entrypoint?: string | null;
        isolation_key?: string | null;
        kind?: version.VersionGraphWorkflowNodesKind;
        nodes?: Array<unknown>;
        try_block?: {
          type?: version.VersionGraphWorkflowNodesTryBlockType;
          nodes: Array<unknown>;
        } | null;
        catch_block?: {
          type?: version.VersionGraphWorkflowNodesCatchBlockType;
          nodes: Array<unknown>;
        } | null;
        finally_block?: {
          type?: version.VersionGraphWorkflowNodesFinallyBlockType;
          nodes: Array<unknown>;
        } | null;
        branches?: Array<{ condition: string | null; nodes: Array<unknown> }>;
        discriminant?: string;
        class_name?: string;
        functions?: Record<
          string,
          {
            type: version.VersionGraphWorkflowNodesFunctionsType;
            name: string;
            nodes: Array<unknown>;
          }
        >;
        payload?: {
          type: version.VersionGraphWorkflowNodesPayloadType;
          fields?: Record<string, unknown>;
        };
      }>;
    };
  } | null;
};

/** The input of the method `putWorkflow`. */
export type PutWorkflowInput = {
  account_id: string;
  workflow_name: string;
  script_name: string;
  class_name: string;
  jurisdiction?: workflow.WorkflowJurisdiction;
  schedules?: Array<{ cron: string }>;
  limits?: { steps?: number };
  concurrency?: { limit?: number };
  default_retention?: {
    success_retention?: unknown;
    error_retention?: unknown;
  };
};

/** What the method `putWorkflow` returns. */
export type PutWorkflowOutput = {
  name: string;
  id: string;
  script_name: string;
  class_name: string;
  created_on: string;
  modified_on: string;
  version_id: string;
  is_deleted?: number;
  terminator_running?: number;
  jurisdiction?: workflow.WorkflowJurisdiction;
  triggered_on?: string;
};

/** The input of the method `getWorkflow`. */
export type GetWorkflowInput = { account_id: string; workflow_name: string };

/** What the method `getWorkflow` returns. */
export type GetWorkflowOutput = {
  name: string;
  id: string;
  script_name: string;
  class_name: string;
  created_on: string;
  modified_on: string;
  script_deleted?: boolean;
  schedules?: Array<{ cron: string; next_instance: string }>;
  instances: Record<string, number>;
  triggered_on?: string | null;
  jurisdiction?: workflow.WorkflowJurisdiction;
};

/** The input of the method `listWorkflows`. */
export type ListWorkflowsInput = {
  account_id: string;
  page?: number;
  per_page?: number;
  search?: string;
};

/** What the method `listWorkflows` returns. */
export type ListWorkflowsOutput = {
  result: Array<{
    name: string;
    id: string;
    script_name: string;
    class_name: string;
    created_on: string;
    modified_on: string;
    script_deleted?: boolean;
    schedules?: Array<{ cron: string; next_instance: string }>;
    instances: Record<string, number>;
    triggered_on?: string | null;
    jurisdiction?: workflow.WorkflowJurisdiction;
  }>;
  result_info: {
    count: number;
    page: number;
    per_page: number;
    total_count: number;
    total_pages: number;
  };
};

/** The input of the method `deleteWorkflow`. */
export type DeleteWorkflowInput = { account_id: string; workflow_name: string };

/** What the method `deleteWorkflow` returns. */
export type DeleteWorkflowOutput = { status: "ok"; success?: boolean };

/**
 * A client of Cloudflare Workflows. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages, or `{ body, ...headers }` when the
 * answer is bytes, such as a stored value. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class Workflows extends CloudflareClient {
  /** `POST /accounts/{account_id}/workflows/concurrency` */
  readonly createConcurrencyKey = method<
    CreateConcurrencyKeyInput,
    CreateConcurrencyKeyOutput,
    Errors<"createConcurrencyKey">
  >(
    this,
    "POST /accounts/{account_id}/workflows/concurrency",
    errors.createConcurrencyKey,
    (input) => ({
      path: { account_id: input.account_id },
      body: { name: input.name, limit: input.limit, grouped: input.grouped },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/concurrency/{key_id}` */
  readonly getConcurrencyKey = method<
    GetConcurrencyKeyInput,
    GetConcurrencyKeyOutput,
    Errors<"getConcurrencyKey">
  >(
    this,
    "GET /accounts/{account_id}/workflows/concurrency/{key_id}",
    errors.getConcurrencyKey,
    (input) => ({
      path: { account_id: input.account_id, key_id: input.key_id },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/concurrency` */
  readonly listConcurrencyKeys = pagedMethod<
    ListConcurrencyKeysInput,
    ListConcurrencyKeysOutput,
    Errors<"listConcurrencyKeys">
  >(
    this,
    "GET /accounts/{account_id}/workflows/concurrency",
    errors.listConcurrencyKeys,
    (input) => ({
      path: { account_id: input.account_id },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `PATCH /accounts/{account_id}/workflows/concurrency/{key_id}` */
  readonly updateConcurrencyKey = method<
    UpdateConcurrencyKeyInput,
    UpdateConcurrencyKeyOutput,
    Errors<"updateConcurrencyKey">
  >(
    this,
    "PATCH /accounts/{account_id}/workflows/concurrency/{key_id}",
    errors.updateConcurrencyKey,
    (input) => ({
      path: { account_id: input.account_id, key_id: input.key_id },
      body: { limit: input.limit },
    }),
  );

  /** `DELETE /accounts/{account_id}/workflows/concurrency/{key_id}` */
  readonly deleteConcurrencyKey = method<
    DeleteConcurrencyKeyInput,
    DeleteConcurrencyKeyOutput,
    Errors<"deleteConcurrencyKey">
  >(
    this,
    "DELETE /accounts/{account_id}/workflows/concurrency/{key_id}",
    errors.deleteConcurrencyKey,
    (input) => ({
      path: { account_id: input.account_id, key_id: input.key_id },
    }),
  );

  /** `POST /accounts/{account_id}/workflows/{workflow_name}/instances` */
  readonly createInstance = method<
    CreateInstanceInput,
    CreateInstanceOutput,
    Errors<"createInstance">
  >(
    this,
    "POST /accounts/{account_id}/workflows/{workflow_name}/instances",
    errors.createInstance,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      body: {
        instance_id: input.instance_id,
        params: input.params,
        instance_retention: input.instance_retention,
        location_hint: input.location_hint,
      },
    }),
  );

  /** `POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch` */
  readonly createInstances = method<
    CreateInstancesInput,
    CreateInstancesOutput,
    Errors<"createInstances">
  >(
    this,
    "POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch",
    errors.createInstances,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      body: input.body,
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/instances` */
  readonly listInstances = pagedMethod<
    ListInstancesInput,
    ListInstancesOutput,
    Errors<"listInstances">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/instances",
    errors.listInstances,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      query: {
        cursor: input.cursor,
        direction: input.direction,
        page: input.page,
        per_page: input.per_page,
        status: input.status,
        date_start: input.date_start,
        date_end: input.date_end,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}` */
  readonly getInstance = method<
    GetInstanceInput,
    GetInstanceOutput,
    Errors<"getInstance">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}",
    errors.getInstance,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
      },
      query: { simple: input.simple, order: input.order },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/step` */
  readonly getInstanceStep = answerMethod<
    GetInstanceStepInput,
    GetInstanceStepOutput,
    Errors<"getInstanceStep">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/step",
    errors.getInstanceStep,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
      },
      query: { name: input.name, type: input.type, attempt: input.attempt },
    }),
    { headers: {}, jsonResult: true },
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/subscribe/token` */
  readonly createSubscriptionToken = method<
    CreateSubscriptionTokenInput,
    CreateSubscriptionTokenOutput,
    Errors<"createSubscriptionToken">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/subscribe/token",
    errors.createSubscriptionToken,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/events/{event_type}` */
  readonly sendEvent = method<
    SendEventInput,
    SendEventOutput,
    Errors<"sendEvent">
  >(
    this,
    "POST /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/events/{event_type}",
    errors.sendEvent,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
        event_type: input.event_type,
      },
      body: input.body,
    }),
  );

  /** `PATCH /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/status` */
  readonly changeInstanceStatus = method<
    ChangeInstanceStatusInput,
    ChangeInstanceStatusOutput,
    Errors<"changeInstanceStatus">
  >(
    this,
    "PATCH /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}/status",
    errors.changeInstanceStatus,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
      },
      body: {
        status: input.status,
        rollback: input.rollback,
        from: input.from,
      },
    }),
  );

  /** `POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch/terminate` */
  readonly terminateInstances = method<
    TerminateInstancesInput,
    TerminateInstancesOutput,
    Errors<"terminateInstances">
  >(
    this,
    "POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch/terminate",
    errors.terminateInstances,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      body: input.body,
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/instances/terminate` */
  readonly getTerminationStatus = method<
    GetTerminationStatusInput,
    GetTerminationStatusOutput,
    Errors<"getTerminationStatus">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/instances/terminate",
    errors.getTerminationStatus,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}` */
  readonly deleteInstance = method<
    DeleteInstanceInput,
    DeleteInstanceOutput,
    Errors<"deleteInstance">
  >(
    this,
    "DELETE /accounts/{account_id}/workflows/{workflow_name}/instances/{instance_id}",
    errors.deleteInstance,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        instance_id: input.instance_id,
      },
    }),
  );

  /** `POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch/delete` */
  readonly deleteInstances = method<
    DeleteInstancesInput,
    DeleteInstancesOutput,
    Errors<"deleteInstances">
  >(
    this,
    "POST /accounts/{account_id}/workflows/{workflow_name}/instances/batch/delete",
    errors.deleteInstances,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      body: { instances: input.instances },
    }),
  );

  /** `GET /accounts/{account_id}/triggers/{script_name}` */
  readonly getScriptTriggers = method<
    GetScriptTriggersInput,
    GetScriptTriggersOutput,
    Errors<"getScriptTriggers">
  >(
    this,
    "GET /accounts/{account_id}/triggers/{script_name}",
    errors.getScriptTriggers,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `PUT /accounts/{account_id}/triggers/{script_name}` */
  readonly replaceScriptTriggers = method<
    ReplaceScriptTriggersInput,
    ReplaceScriptTriggersOutput,
    Errors<"replaceScriptTriggers">
  >(
    this,
    "PUT /accounts/{account_id}/triggers/{script_name}",
    errors.replaceScriptTriggers,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      body: input.body,
    }),
  );

  /** `PATCH /accounts/{account_id}/triggers/{script_name}` */
  readonly addScriptTriggers = method<
    AddScriptTriggersInput,
    AddScriptTriggersOutput,
    Errors<"addScriptTriggers">
  >(
    this,
    "PATCH /accounts/{account_id}/triggers/{script_name}",
    errors.addScriptTriggers,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
      body: input.body,
    }),
  );

  /** `DELETE /accounts/{account_id}/triggers/{script_name}` */
  readonly deleteScriptTriggers = method<
    DeleteScriptTriggersInput,
    DeleteScriptTriggersOutput,
    Errors<"deleteScriptTriggers">
  >(
    this,
    "DELETE /accounts/{account_id}/triggers/{script_name}",
    errors.deleteScriptTriggers,
    (input) => ({
      path: { account_id: input.account_id, script_name: input.script_name },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/settings` */
  readonly getSettings = method<
    GetSettingsInput,
    GetSettingsOutput,
    Errors<"getSettings">
  >(
    this,
    "GET /accounts/{account_id}/workflows/settings",
    errors.getSettings,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `PATCH /accounts/{account_id}/workflows/settings` */
  readonly updateSettings = method<
    UpdateSettingsInput,
    UpdateSettingsOutput,
    Errors<"updateSettings">
  >(
    this,
    "PATCH /accounts/{account_id}/workflows/settings",
    errors.updateSettings,
    (input) => ({
      path: { account_id: input.account_id },
      body: { default_retention: input.default_retention },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/versions` */
  readonly listVersions = pagedMethod<
    ListVersionsInput,
    ListVersionsOutput,
    Errors<"listVersions">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/versions",
    errors.listVersions,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      query: { page: input.page, per_page: input.per_page },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}` */
  readonly getVersion = method<
    GetVersionInput,
    GetVersionOutput,
    Errors<"getVersion">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}",
    errors.getVersion,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        version_id: input.version_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}/dag` */
  readonly getVersionDag = method<
    GetVersionDagInput,
    GetVersionDagOutput,
    Errors<"getVersionDag">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}/dag",
    errors.getVersionDag,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        version_id: input.version_id,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}/graph` */
  readonly getVersionGraph = method<
    GetVersionGraphInput,
    GetVersionGraphOutput,
    Errors<"getVersionGraph">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}/versions/{version_id}/graph",
    errors.getVersionGraph,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
        version_id: input.version_id,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/workflows/{workflow_name}` */
  readonly putWorkflow = method<
    PutWorkflowInput,
    PutWorkflowOutput,
    Errors<"putWorkflow">
  >(
    this,
    "PUT /accounts/{account_id}/workflows/{workflow_name}",
    errors.putWorkflow,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
      body: {
        script_name: input.script_name,
        class_name: input.class_name,
        jurisdiction: input.jurisdiction,
        schedules: input.schedules,
        limits: input.limits,
        concurrency: input.concurrency,
        default_retention: input.default_retention,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workflows/{workflow_name}` */
  readonly getWorkflow = method<
    GetWorkflowInput,
    GetWorkflowOutput,
    Errors<"getWorkflow">
  >(
    this,
    "GET /accounts/{account_id}/workflows/{workflow_name}",
    errors.getWorkflow,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
    }),
  );

  /** `GET /accounts/{account_id}/workflows` */
  readonly listWorkflows = pagedMethod<
    ListWorkflowsInput,
    ListWorkflowsOutput,
    Errors<"listWorkflows">
  >(
    this,
    "GET /accounts/{account_id}/workflows",
    errors.listWorkflows,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        page: input.page,
        per_page: input.per_page,
        search: input.search,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/workflows/{workflow_name}` */
  readonly deleteWorkflow = method<
    DeleteWorkflowInput,
    DeleteWorkflowOutput,
    Errors<"deleteWorkflow">
  >(
    this,
    "DELETE /accounts/{account_id}/workflows/{workflow_name}",
    errors.deleteWorkflow,
    (input) => ({
      path: {
        account_id: input.account_id,
        workflow_name: input.workflow_name,
      },
    }),
  );
}
