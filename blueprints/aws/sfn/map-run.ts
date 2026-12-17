// Generated from map-run.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: ["RUNNING", "SUCCEEDED", "FAILED", "ABORTED"],
} as const;

/** The values of `status`. */
export type MapRunStatus = (typeof values.status)[number];

/** The Step Functions Map Run, with the fields of all of its calls. */
export type MapRun = {
  mapRunArn: string;
  executionArn?: string;
  status?: MapRunStatus;
  startDate?: Date;
  stopDate?: Date;
  itemCounts?: {
    pending?: number;
    running?: number;
    succeeded?: number;
    failed?: number;
    timedOut?: number;
    aborted?: number;
    total?: number;
    resultsWritten?: number;
    failuresNotRedrivable?: number;
    pendingRedrive?: number;
  };
  executionCounts?: {
    pending?: number;
    running?: number;
    succeeded?: number;
    failed?: number;
    timedOut?: number;
    aborted?: number;
    total?: number;
    resultsWritten?: number;
    failuresNotRedrivable?: number;
    pendingRedrive?: number;
  };
  redriveCount?: number;
  redriveDate?: Date;
  stateMachineArn?: string;
  maxConcurrency?: number;
  toleratedFailurePercentage?: number;
  toleratedFailureCount?: number;
};
