// Generated from execution.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: [
    "RUNNING",
    "SUCCEEDED",
    "FAILED",
    "TIMED_OUT",
    "ABORTED",
    "PENDING_REDRIVE",
  ],
  redriveStatus: ["REDRIVABLE", "NOT_REDRIVABLE", "REDRIVABLE_BY_MAP_RUN"],
  "loggingConfiguration.level": ["ALL", "ERROR", "FATAL", "OFF"],
  "encryptionConfiguration.type": ["AWS_OWNED_KEY", "CUSTOMER_MANAGED_KMS_KEY"],
  "events[].type": [
    "ActivityFailed",
    "ActivityScheduled",
    "ActivityScheduleFailed",
    "ActivityStarted",
    "ActivitySucceeded",
    "ActivityTimedOut",
    "ChoiceStateEntered",
    "ChoiceStateExited",
    "ExecutionAborted",
    "ExecutionFailed",
    "ExecutionStarted",
    "ExecutionSucceeded",
    "ExecutionTimedOut",
    "FailStateEntered",
    "LambdaFunctionFailed",
    "LambdaFunctionScheduled",
    "LambdaFunctionScheduleFailed",
    "LambdaFunctionStarted",
    "LambdaFunctionStartFailed",
    "LambdaFunctionSucceeded",
    "LambdaFunctionTimedOut",
    "MapIterationAborted",
    "MapIterationFailed",
    "MapIterationStarted",
    "MapIterationSucceeded",
    "MapStateAborted",
    "MapStateEntered",
    "MapStateExited",
    "MapStateFailed",
    "MapStateStarted",
    "MapStateSucceeded",
    "ParallelStateAborted",
    "ParallelStateEntered",
    "ParallelStateExited",
    "ParallelStateFailed",
    "ParallelStateStarted",
    "ParallelStateSucceeded",
    "PassStateEntered",
    "PassStateExited",
    "SucceedStateEntered",
    "SucceedStateExited",
    "TaskFailed",
    "TaskScheduled",
    "TaskStarted",
    "TaskStartFailed",
    "TaskStateAborted",
    "TaskStateEntered",
    "TaskStateExited",
    "TaskSubmitFailed",
    "TaskSubmitted",
    "TaskSucceeded",
    "TaskTimedOut",
    "WaitStateAborted",
    "WaitStateEntered",
    "WaitStateExited",
    "MapRunAborted",
    "MapRunFailed",
    "MapRunStarted",
    "MapRunSucceeded",
    "ExecutionRedriven",
    "MapRunRedriven",
    "EvaluationFailed",
  ],
} as const;

/** The values of `status`. */
export type ExecutionStatus = (typeof values.status)[number];

/** The values of `redriveStatus`. */
export type ExecutionRedriveStatus = (typeof values.redriveStatus)[number];

/** The values of `loggingConfiguration.level`. */
export type ExecutionLoggingConfigurationLevel =
  (typeof values)["loggingConfiguration.level"][number];

/** The values of `encryptionConfiguration.type`. */
export type ExecutionEncryptionConfigurationType =
  (typeof values)["encryptionConfiguration.type"][number];

/** The values of `events[].type`. */
export type ExecutionEventsType = (typeof values)["events[].type"][number];

/** The Step Functions execution, with the fields of all of its calls. */
export type Execution = {
  executionArn: string;
  stateMachineArn?: string;
  name?: string;
  input?: string;
  traceHeader?: string;
  status?: ExecutionStatus;
  startDate?: Date;
  stopDate?: Date;
  inputDetails?: { included?: boolean };
  output?: string;
  outputDetails?: { included?: boolean };
  mapRunArn?: string;
  error?: string;
  cause?: string;
  stateMachineVersionArn?: string;
  stateMachineAliasArn?: string;
  redriveCount?: number;
  redriveDate?: Date;
  redriveStatus?: ExecutionRedriveStatus;
  redriveStatusReason?: string;
  itemCount?: number;
  stateMachineName?: string;
  definition?: string;
  roleArn?: string;
  updateDate?: Date;
  loggingConfiguration?: {
    level?: ExecutionLoggingConfigurationLevel;
    includeExecutionData?: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup?: { logGroupArn?: string } }>;
  };
  tracingConfiguration?: { enabled?: boolean };
  label?: string;
  revisionId?: string;
  encryptionConfiguration?: {
    kmsKeyId?: string;
    kmsDataKeyReusePeriodSeconds?: number;
    type?: ExecutionEncryptionConfigurationType;
  };
  events?: Array<{
    timestamp?: Date;
    type?: ExecutionEventsType;
    id?: number;
    previousEventId?: number;
    activityFailedEventDetails?: { error?: string; cause?: string };
    activityScheduleFailedEventDetails?: { error?: string; cause?: string };
    activityScheduledEventDetails?: {
      resource?: string;
      input?: string;
      inputDetails?: { truncated?: boolean };
      timeoutInSeconds?: number;
      heartbeatInSeconds?: number;
    };
    activityStartedEventDetails?: { workerName?: string };
    activitySucceededEventDetails?: {
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    activityTimedOutEventDetails?: { error?: string; cause?: string };
    taskFailedEventDetails?: {
      resourceType?: string;
      resource?: string;
      error?: string;
      cause?: string;
    };
    taskScheduledEventDetails?: {
      resourceType?: string;
      resource?: string;
      region?: string;
      parameters?: string;
      timeoutInSeconds?: number;
      heartbeatInSeconds?: number;
      taskCredentials?: { roleArn?: string };
    };
    taskStartFailedEventDetails?: {
      resourceType?: string;
      resource?: string;
      error?: string;
      cause?: string;
    };
    taskStartedEventDetails?: { resourceType?: string; resource?: string };
    taskSubmitFailedEventDetails?: {
      resourceType?: string;
      resource?: string;
      error?: string;
      cause?: string;
    };
    taskSubmittedEventDetails?: {
      resourceType?: string;
      resource?: string;
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    taskSucceededEventDetails?: {
      resourceType?: string;
      resource?: string;
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    taskTimedOutEventDetails?: {
      resourceType?: string;
      resource?: string;
      error?: string;
      cause?: string;
    };
    executionFailedEventDetails?: { error?: string; cause?: string };
    executionStartedEventDetails?: {
      input?: string;
      inputDetails?: { truncated?: boolean };
      roleArn?: string;
      stateMachineAliasArn?: string;
      stateMachineVersionArn?: string;
    };
    executionSucceededEventDetails?: {
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    executionAbortedEventDetails?: { error?: string; cause?: string };
    executionTimedOutEventDetails?: { error?: string; cause?: string };
    executionRedrivenEventDetails?: { redriveCount?: number };
    mapStateStartedEventDetails?: { length?: number };
    mapIterationStartedEventDetails?: { name?: string; index?: number };
    mapIterationSucceededEventDetails?: { name?: string; index?: number };
    mapIterationFailedEventDetails?: { name?: string; index?: number };
    mapIterationAbortedEventDetails?: { name?: string; index?: number };
    lambdaFunctionFailedEventDetails?: { error?: string; cause?: string };
    lambdaFunctionScheduleFailedEventDetails?: {
      error?: string;
      cause?: string;
    };
    lambdaFunctionScheduledEventDetails?: {
      resource?: string;
      input?: string;
      inputDetails?: { truncated?: boolean };
      timeoutInSeconds?: number;
      taskCredentials?: { roleArn?: string };
    };
    lambdaFunctionStartFailedEventDetails?: { error?: string; cause?: string };
    lambdaFunctionSucceededEventDetails?: {
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    lambdaFunctionTimedOutEventDetails?: { error?: string; cause?: string };
    stateEnteredEventDetails?: {
      name?: string;
      input?: string;
      inputDetails?: { truncated?: boolean };
    };
    stateExitedEventDetails?: {
      name?: string;
      output?: string;
      outputDetails?: { truncated?: boolean };
      assignedVariables?: Record<string, string>;
      assignedVariablesDetails?: { truncated?: boolean };
    };
    mapRunStartedEventDetails?: { mapRunArn?: string };
    mapRunFailedEventDetails?: { error?: string; cause?: string };
    mapRunRedrivenEventDetails?: { mapRunArn?: string; redriveCount?: number };
    evaluationFailedEventDetails?: {
      error?: string;
      cause?: string;
      location?: string;
      state?: string;
    };
  }>;
};
