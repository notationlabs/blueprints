// Generated from the blueprints of aws/sfn by `pok generate`. Do not edit.

import {
  SFNClient,
  CreateActivityCommand,
  DescribeActivityCommand,
  ListActivitiesCommand,
  DeleteActivityCommand,
  GetActivityTaskCommand,
  StartExecutionCommand,
  StartSyncExecutionCommand,
  DescribeExecutionCommand,
  DescribeStateMachineForExecutionCommand,
  ListExecutionsCommand,
  GetExecutionHistoryCommand,
  StopExecutionCommand,
  RedriveExecutionCommand,
  SendTaskSuccessCommand,
  SendTaskFailureCommand,
  SendTaskHeartbeatCommand,
  DescribeMapRunCommand,
  ListMapRunsCommand,
  UpdateMapRunCommand,
  CreateStateMachineAliasCommand,
  DescribeStateMachineAliasCommand,
  ListStateMachineAliasesCommand,
  UpdateStateMachineAliasCommand,
  DeleteStateMachineAliasCommand,
  PublishStateMachineVersionCommand,
  ListStateMachineVersionsCommand,
  DeleteStateMachineVersionCommand,
  CreateStateMachineCommand,
  DescribeStateMachineCommand,
  ListStateMachinesCommand,
  UpdateStateMachineCommand,
  DeleteStateMachineCommand,
  ListTagsForResourceCommand,
  TagResourceCommand,
  UntagResourceCommand,
  ValidateStateMachineDefinitionCommand,
  TestStateCommand,
} from "@aws-sdk/client-sfn";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as activity from "./activity.ts";
import type * as execution from "./execution.ts";
import type * as mapRun from "./map-run.ts";
import type * as stateMachineVersion from "./state-machine-version.ts";
import type * as stateMachine from "./state-machine.ts";

export * from "@notation/blueprints-core";
export {
  AwsError,
  AwsNotFoundError,
  AwsAlreadyExistsError,
  AwsPreconditionError,
  AwsUnavailableError,
  AwsQuotaExceededError,
  AwsInvalidInputError,
  AwsPermissionError,
  AwsNetworkError,
  AwsCancelledError,
  type AwsClientOptions,
  type CallOptions,
  type Credentials,
} from "./client.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createActivity: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Tag values and keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : = + - @",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Illegal tag, missing tag key or value. To tag successfully, you must specify both key and value.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message: "Invalid Encryption Configuration: Must set a valid kmsKeyId.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsKeyId is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsDataKeyReusePeriodSeconds is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'encryptionConfiguration.type' failed to satisfy constraint: Member must not be null",
    },
    { kind: "already exists", code: "ActivityAlreadyExists", status: 400 },
    { kind: "quota", code: "ActivityLimitExceeded", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidName", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "quota", code: "TooManyTags", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message: "TagKey cannot be null",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeActivity: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'activityArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "not found", code: "ActivityDoesNotExist", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listActivities: [
    {
      kind: "invalid input",
      code: "InvalidToken",
      status: 400,
      message: "Invalid Token: 'Invalid token'",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  deleteActivity: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'activityArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  getActivityTask: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'activityArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "not found", code: "ActivityDoesNotExist", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "quota", code: "ActivityWorkerLimitExceeded", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  startExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "already exists", code: "ExecutionAlreadyExists", status: 400 },
    { kind: "quota", code: "ExecutionLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "InvalidExecutionInput", status: 400 },
    { kind: "invalid input", code: "InvalidName", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  startSyncExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "InvalidExecutionInput", status: 400 },
    { kind: "invalid input", code: "InvalidName", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    { kind: "refused", code: "StateMachineTypeNotSupported", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeStateMachineForExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listExecutions: [
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    { kind: "refused", code: "StateMachineTypeNotSupported", status: 400 },
    { kind: "invalid input", code: "InvalidToken", status: 400 },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  getExecutionHistory: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    { kind: "invalid input", code: "InvalidToken", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  stopExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  redriveExecution: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "quota", code: "ExecutionLimitExceeded", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    { kind: "refused", code: "ExecutionNotRedrivable", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  sendTaskSuccess: [
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "invalid input", code: "InvalidToken", status: 400 },
    { kind: "invalid input", code: "InvalidOutput", status: 400 },
    { kind: "not found", code: "TaskDoesNotExist", status: 400 },
    { kind: "refused", code: "TaskTimedOut", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  sendTaskFailure: [
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "invalid input", code: "InvalidToken", status: 400 },
    { kind: "not found", code: "TaskDoesNotExist", status: 400 },
    { kind: "refused", code: "TaskTimedOut", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  sendTaskHeartbeat: [
    { kind: "invalid input", code: "InvalidToken", status: 400 },
    { kind: "not found", code: "TaskDoesNotExist", status: 400 },
    { kind: "refused", code: "TaskTimedOut", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeMapRun: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'mapRunArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listMapRuns: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'executionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "not found", code: "ExecutionDoesNotExist", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidToken",
      status: 400,
      message: "Invalid Token: 'Invalid token'",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  updateMapRun: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'mapRunArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Cannot update completed MapRun {mapRunArn}",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  createStateMachineAlias: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'routingConfiguration' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Sum of routing configuration weights must equal 100. Received: [{weights}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Routing configuration must contain distinct state machine version ARNs. Received: [{versions}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'routingConfiguration.1.member.stateMachineVersionArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Routing configuration must contain state machine version ARNs. Received: [{versions}]",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "invalid input", code: "InvalidName", status: 400 },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "quota", code: "ServiceQuotaExceededException" },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 400,
      message:
        "Failed to create alias because an alias with the same name and a different routing configuration already exists.",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeStateMachineAlias: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineAliasArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listStateMachineAliases: [
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidToken",
      status: 400,
      message: "Invalid Token: 'Invalid token'",
    },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  updateStateMachineAlias: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineAliasArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Sum of routing configuration weights must equal 100. Received: [{weights}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Routing configuration must contain distinct state machine version ARNs. Received: [{versions}]",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'routingConfiguration.1.member.stateMachineVersionArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Routing configuration must contain state machine version ARNs. Received: [{versions}]",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  deleteStateMachineAlias: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineAliasArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  publishStateMachineVersion: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "quota", code: "ServiceQuotaExceededException" },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 400,
      message:
        "Failed to publish the State Machine version for revision {revisionId}. The current State Machine revision is {currentRevisionId}.",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listStateMachineVersions: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidToken",
      status: 400,
      message: "Invalid Token: 'Invalid token'",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  deleteStateMachineVersion: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineVersionArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "retry", code: "ConflictException" },
    {
      kind: "refused",
      code: "ConflictException",
      status: 400,
      message:
        "Version to be deleted must not be referenced by an alias. Current list of aliases referencing this version: [{aliases}]",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  createStateMachine: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'definition' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'roleArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Must specify exactly one Log Destination.",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Must set valid CloudWatch Log Group ARN.",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Log Group ARN must be provided with '*' qualifier.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Tag values and keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : = + - @",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Illegal tag, missing tag key or value. To tag successfully, you must specify both key and value.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message: "Invalid Encryption Configuration: Must set a valid kmsKeyId.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsKeyId is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsDataKeyReusePeriodSeconds is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'encryptionConfiguration.type' failed to satisfy constraint: Member must not be null",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "InvalidDefinition", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLoggingConfiguration", status: 400 },
    { kind: "invalid input", code: "InvalidName", status: 400 },
    { kind: "invalid input", code: "InvalidTracingConfiguration", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "already exists", code: "StateMachineAlreadyExists", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "quota", code: "StateMachineLimitExceeded", status: 400 },
    { kind: "refused", code: "StateMachineTypeNotSupported", status: 400 },
    { kind: "quota", code: "TooManyTags", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message: "TagKey cannot be null",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  describeStateMachine: [
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listStateMachines: [
    {
      kind: "invalid input",
      code: "InvalidToken",
      status: 400,
      message: "Invalid Token: 'Invalid token'",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  updateStateMachine: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Must specify exactly one Log Destination.",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Must set valid CloudWatch Log Group ARN.",
    },
    {
      kind: "invalid input",
      code: "InvalidLoggingConfiguration",
      status: 400,
      message:
        "Invalid Logging Configuration: Log Group ARN must be provided with '*' qualifier.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message: "Invalid Encryption Configuration: Must set a valid kmsKeyId.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsKeyId is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
      message:
        "Invalid Encryption Configuration: Custom kmsDataKeyReusePeriodSeconds is not allowed when selecting AWS_OWNED_KEY.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'encryptionConfiguration.type' failed to satisfy constraint: Member must not be null",
    },
    { kind: "retry", code: "ConflictException" },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "InvalidDefinition", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidEncryptionConfiguration",
      status: 400,
    },
    { kind: "invalid input", code: "InvalidLoggingConfiguration", status: 400 },
    { kind: "invalid input", code: "InvalidTracingConfiguration", status: 400 },
    { kind: "permission", code: "KmsAccessDeniedException", status: 400 },
    { kind: "retry", code: "KmsThrottlingException", status: 400 },
    { kind: "retry", code: "StateMachineDeleting", status: 400 },
    { kind: "not found", code: "StateMachineDoesNotExist", status: 400 },
    { kind: "invalid input", code: "MissingRequiredParameter", status: 400 },
    { kind: "quota", code: "ServiceQuotaExceededException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  deleteStateMachine: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'stateMachineArn' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  listTagsForResource: [
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'tags' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Tag values and keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : = + - @",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Illegal tag, missing tag key or value. To tag successfully, you must specify both key and value.",
    },
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "quota", code: "TooManyTags", status: 400 },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message: "TagKey cannot be null",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  untagResource: [
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "not found", code: "ResourceNotFound", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  validateStateMachineDefinition: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'definition' failed to satisfy constraint: Member must not be null",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
  testState: [
    { kind: "invalid input", code: "InvalidArn", status: 400 },
    { kind: "invalid input", code: "InvalidDefinition", status: 400 },
    { kind: "invalid input", code: "InvalidExecutionInput", status: 400 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 400 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createActivity`. */
export type CreateActivityInput = {
  name: string;
  tags?: Array<{ key: string; value: string }>;
  encryptionConfiguration?:
    | { type: "AWS_OWNED_KEY" }
    | {
        kmsKeyId: string;
        kmsDataKeyReusePeriodSeconds?: number;
        type: "CUSTOMER_MANAGED_KMS_KEY";
      };
};

/** What the method `createActivity` returns. */
export type CreateActivityOutput = { activityArn: string; creationDate: Date };

/** The input of the method `describeActivity`. */
export type DescribeActivityInput = { activityArn: string };

/** What the method `describeActivity` returns. */
export type DescribeActivityOutput = {
  activityArn: string;
  name: string;
  creationDate: Date;
  encryptionConfiguration:
    | { type: "AWS_OWNED_KEY" }
    | {
        kmsKeyId: string;
        kmsDataKeyReusePeriodSeconds?: number;
        type: "CUSTOMER_MANAGED_KMS_KEY";
      };
};

/** The input of the method `listActivities`. */
export type ListActivitiesInput = { maxResults?: number; nextToken?: string };

/** What the method `listActivities` returns. */
export type ListActivitiesOutput = {
  activities: Array<{ activityArn: string; name: string; creationDate: Date }>;
  nextToken?: string;
};

/** The input of the method `deleteActivity`. */
export type DeleteActivityInput = { activityArn: string };

/** What the method `deleteActivity` returns. */
export type DeleteActivityOutput = {};

/** The input of the method `getActivityTask`. */
export type GetActivityTaskInput = { activityArn: string; workerName?: string };

/** What the method `getActivityTask` returns. */
export type GetActivityTaskOutput = { taskToken?: string; input?: string };

/** The input of the method `startExecution`. */
export type StartExecutionInput = {
  stateMachineArn: string;
  name?: string;
  input?: string;
  traceHeader?: string;
};

/** What the method `startExecution` returns. */
export type StartExecutionOutput = { executionArn: string; startDate: Date };

/** The input of the method `startSyncExecution`. */
export type StartSyncExecutionInput = {
  stateMachineArn: string;
  name?: string;
  input?: string;
  traceHeader?: string;
  includedData?: "ALL_DATA" | "METADATA_ONLY";
};

/** What the method `startSyncExecution` returns. */
export type StartSyncExecutionOutput = {
  executionArn: string;
  stateMachineArn: string;
  name: string;
  startDate: Date;
  stopDate?: Date;
  status: "SUCCEEDED" | "FAILED" | "TIMED_OUT";
  error?: string;
  cause?: string;
  input?: string;
  inputDetails?: { included: boolean };
  output?: string;
  outputDetails?: { included: boolean };
  traceHeader?: string;
  billingDetails?: {
    billedMemoryUsedInMB?: number;
    billedDurationInMilliseconds?: number;
  };
};

/** The input of the method `describeExecution`. */
export type DescribeExecutionInput = {
  executionArn: string;
  includedData?: "ALL_DATA" | "METADATA_ONLY";
};

/** What the method `describeExecution` returns. */
export type DescribeExecutionOutput = {
  executionArn: string;
  stateMachineArn: string;
  name: string;
  status: execution.ExecutionStatus;
  startDate: Date;
  stopDate?: Date;
  input?: string;
  inputDetails?: { included: boolean };
  output?: string;
  outputDetails?: { included: boolean };
  traceHeader?: string;
  mapRunArn?: string;
  error?: string;
  cause?: string;
  stateMachineVersionArn?: string;
  stateMachineAliasArn?: string;
  redriveCount?: number;
  redriveDate?: Date;
  redriveStatus?: execution.ExecutionRedriveStatus;
  redriveStatusReason?: string;
};

/** The input of the method `describeStateMachineForExecution`. */
export type DescribeStateMachineForExecutionInput = {
  executionArn: string;
  includedData?: "ALL_DATA" | "METADATA_ONLY";
};

/** What the method `describeStateMachineForExecution` returns. */
export type DescribeStateMachineForExecutionOutput = {
  stateMachineArn: string;
  name: string;
  definition: string;
  roleArn: string;
  updateDate: Date;
  loggingConfiguration: {
    level: execution.ExecutionLoggingConfigurationLevel;
    includeExecutionData: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup: { logGroupArn: string } }>;
  };
  tracingConfiguration: { enabled: boolean };
  mapRunArn?: string;
  label?: string;
  revisionId?: string;
  encryptionConfiguration: {
    kmsKeyId?: string;
    kmsDataKeyReusePeriodSeconds?: number;
    type: execution.ExecutionEncryptionConfigurationType;
  };
  variableReferences?: Record<string, Array<string>>;
};

/** The input of the method `listExecutions`. */
export type ListExecutionsInput = (
  | { stateMachineArn: string; mapRunArn?: never }
  | { stateMachineArn?: never; mapRunArn: string }
) & {
  statusFilter?:
    | "RUNNING"
    | "SUCCEEDED"
    | "FAILED"
    | "TIMED_OUT"
    | "ABORTED"
    | "PENDING_REDRIVE";
  maxResults?: number;
  nextToken?: string;
  redriveFilter?: "REDRIVEN" | "NOT_REDRIVEN";
};

/** What the method `listExecutions` returns. */
export type ListExecutionsOutput = {
  executions: Array<{
    executionArn: string;
    stateMachineArn: string;
    name: string;
    status: execution.ExecutionStatus;
    startDate: Date;
    stopDate?: Date;
    mapRunArn?: string;
    itemCount?: number;
    stateMachineVersionArn?: string;
    stateMachineAliasArn?: string;
    redriveCount?: number;
    redriveDate?: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `getExecutionHistory`. */
export type GetExecutionHistoryInput = {
  executionArn: string;
  maxResults?: number;
  reverseOrder?: boolean;
  nextToken?: string;
  includeExecutionData?: boolean;
};

/** What the method `getExecutionHistory` returns. */
export type GetExecutionHistoryOutput = {
  events: Array<{
    timestamp: Date;
    type: execution.ExecutionEventsType;
    id: number;
    previousEventId?: number;
    activityFailedEventDetails?: { error?: string; cause?: string };
    activityScheduleFailedEventDetails?: { error?: string; cause?: string };
    activityScheduledEventDetails?: {
      resource: string;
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
      resourceType: string;
      resource: string;
      error?: string;
      cause?: string;
    };
    taskScheduledEventDetails?: {
      resourceType: string;
      resource: string;
      region: string;
      parameters: string;
      timeoutInSeconds?: number;
      heartbeatInSeconds?: number;
      taskCredentials?: { roleArn?: string };
    };
    taskStartFailedEventDetails?: {
      resourceType: string;
      resource: string;
      error?: string;
      cause?: string;
    };
    taskStartedEventDetails?: { resourceType: string; resource: string };
    taskSubmitFailedEventDetails?: {
      resourceType: string;
      resource: string;
      error?: string;
      cause?: string;
    };
    taskSubmittedEventDetails?: {
      resourceType: string;
      resource: string;
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    taskSucceededEventDetails?: {
      resourceType: string;
      resource: string;
      output?: string;
      outputDetails?: { truncated?: boolean };
    };
    taskTimedOutEventDetails?: {
      resourceType: string;
      resource: string;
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
      resource: string;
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
      name: string;
      input?: string;
      inputDetails?: { truncated?: boolean };
    };
    stateExitedEventDetails?: {
      name: string;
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
      state: string;
    };
  }>;
  nextToken?: string;
};

/** The input of the method `stopExecution`. */
export type StopExecutionInput = {
  executionArn: string;
  error?: string;
  cause?: string;
};

/** What the method `stopExecution` returns. */
export type StopExecutionOutput = { stopDate?: Date };

/** The input of the method `redriveExecution`. */
export type RedriveExecutionInput = {
  executionArn: string;
  clientToken?: string;
};

/** What the method `redriveExecution` returns. */
export type RedriveExecutionOutput = { redriveDate?: Date };

/** The input of the method `sendTaskSuccess`. */
export type SendTaskSuccessInput = { taskToken: string; output: string };

/** What the method `sendTaskSuccess` returns. */
export type SendTaskSuccessOutput = {};

/** The input of the method `sendTaskFailure`. */
export type SendTaskFailureInput = {
  taskToken: string;
  error?: string;
  cause?: string;
};

/** What the method `sendTaskFailure` returns. */
export type SendTaskFailureOutput = {};

/** The input of the method `sendTaskHeartbeat`. */
export type SendTaskHeartbeatInput = { taskToken: string };

/** What the method `sendTaskHeartbeat` returns. */
export type SendTaskHeartbeatOutput = {};

/** The input of the method `describeMapRun`. */
export type DescribeMapRunInput = { mapRunArn: string };

/** What the method `describeMapRun` returns. */
export type DescribeMapRunOutput = {
  mapRunArn: string;
  executionArn: string;
  status: mapRun.MapRunStatus;
  startDate: Date;
  stopDate?: Date;
  maxConcurrency: number;
  toleratedFailurePercentage: number;
  toleratedFailureCount: number;
  itemCounts: {
    pending: number;
    running: number;
    succeeded: number;
    failed: number;
    timedOut: number;
    aborted: number;
    total: number;
    resultsWritten: number;
    failuresNotRedrivable?: number;
    pendingRedrive?: number;
  };
  executionCounts: {
    pending: number;
    running: number;
    succeeded: number;
    failed: number;
    timedOut: number;
    aborted: number;
    total: number;
    resultsWritten: number;
    failuresNotRedrivable?: number;
    pendingRedrive?: number;
  };
  redriveCount: number;
  redriveDate?: Date;
};

/** The input of the method `listMapRuns`. */
export type ListMapRunsInput = {
  executionArn: string;
  maxResults?: number;
  nextToken?: string;
};

/** What the method `listMapRuns` returns. */
export type ListMapRunsOutput = {
  mapRuns: Array<{
    executionArn: string;
    mapRunArn: string;
    stateMachineArn: string;
    startDate: Date;
    stopDate?: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `updateMapRun`. */
export type UpdateMapRunInput =
  | {
      mapRunArn: string;
      maxConcurrency: number;
      toleratedFailurePercentage?: number;
      toleratedFailureCount?: number;
    }
  | {
      mapRunArn: string;
      maxConcurrency?: number;
      toleratedFailurePercentage?: number;
      toleratedFailureCount: number;
    }
  | {
      mapRunArn: string;
      maxConcurrency?: number;
      toleratedFailurePercentage: number;
      toleratedFailureCount?: number;
    };

/** What the method `updateMapRun` returns. */
export type UpdateMapRunOutput = {};

/** The input of the method `createStateMachineAlias`. */
export type CreateStateMachineAliasInput = {
  description?: string;
  name: string;
  routingConfiguration: Array<{
    stateMachineVersionArn: string;
    weight?: number;
  }>;
};

/** What the method `createStateMachineAlias` returns. */
export type CreateStateMachineAliasOutput = {
  stateMachineAliasArn: string;
  creationDate: Date;
};

/** The input of the method `describeStateMachineAlias`. */
export type DescribeStateMachineAliasInput = { stateMachineAliasArn: string };

/** What the method `describeStateMachineAlias` returns. */
export type DescribeStateMachineAliasOutput = {
  stateMachineAliasArn: string;
  name: string;
  description?: string;
  routingConfiguration: Array<{
    stateMachineVersionArn: string;
    weight: number;
  }>;
  creationDate: Date;
  updateDate?: Date;
};

/** The input of the method `listStateMachineAliases`. */
export type ListStateMachineAliasesInput = {
  stateMachineArn: string;
  nextToken?: string;
  maxResults?: number;
};

/** What the method `listStateMachineAliases` returns. */
export type ListStateMachineAliasesOutput = {
  stateMachineAliases: Array<{
    stateMachineAliasArn: string;
    creationDate: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `updateStateMachineAlias`. */
export type UpdateStateMachineAliasInput =
  | {
      stateMachineAliasArn: string;
      description: string;
      routingConfiguration?: Array<{
        stateMachineVersionArn: string;
        weight?: number;
      }>;
    }
  | {
      stateMachineAliasArn: string;
      description?: string;
      routingConfiguration: Array<{
        stateMachineVersionArn: string;
        weight?: number;
      }>;
    };

/** What the method `updateStateMachineAlias` returns. */
export type UpdateStateMachineAliasOutput = { updateDate?: Date };

/** The input of the method `deleteStateMachineAlias`. */
export type DeleteStateMachineAliasInput = { stateMachineAliasArn: string };

/** What the method `deleteStateMachineAlias` returns. */
export type DeleteStateMachineAliasOutput = {};

/** The input of the method `publishStateMachineVersion`. */
export type PublishStateMachineVersionInput = {
  stateMachineArn: string;
  revisionId?: string;
  description?: string;
};

/** What the method `publishStateMachineVersion` returns. */
export type PublishStateMachineVersionOutput = {
  creationDate: Date;
  stateMachineVersionArn: string;
};

/** The input of the method `listStateMachineVersions`. */
export type ListStateMachineVersionsInput = {
  stateMachineArn: string;
  nextToken?: string;
  maxResults?: number;
};

/** What the method `listStateMachineVersions` returns. */
export type ListStateMachineVersionsOutput = {
  stateMachineVersions: Array<{
    stateMachineVersionArn: string;
    creationDate: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `deleteStateMachineVersion`. */
export type DeleteStateMachineVersionInput = { stateMachineVersionArn: string };

/** What the method `deleteStateMachineVersion` returns. */
export type DeleteStateMachineVersionOutput = {};

/** The input of the method `createStateMachine`. */
export type CreateStateMachineInput = {
  name: string;
  definition: string;
  roleArn: string;
  type?: stateMachine.StateMachineType;
  loggingConfiguration?: {
    level?: stateMachine.StateMachineLoggingConfigurationLevel;
    includeExecutionData?: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup?: { logGroupArn?: string } }>;
  };
  tags?: Array<{ key: string; value: string }>;
  tracingConfiguration?: { enabled?: boolean };
  publish?: boolean;
  versionDescription?: string;
  encryptionConfiguration?:
    | { type: "AWS_OWNED_KEY" }
    | {
        kmsKeyId: string;
        kmsDataKeyReusePeriodSeconds?: number;
        type: "CUSTOMER_MANAGED_KMS_KEY";
      };
};

/** What the method `createStateMachine` returns. */
export type CreateStateMachineOutput = {
  stateMachineArn: string;
  creationDate: Date;
  stateMachineVersionArn?: string;
};

/** The input of the method `describeStateMachine`. */
export type DescribeStateMachineInput = {
  stateMachineArn: string;
  includedData?: "ALL_DATA" | "METADATA_ONLY";
};

/** What the method `describeStateMachine` returns. */
export type DescribeStateMachineOutput = {
  stateMachineArn: string;
  name: string;
  status: stateMachine.StateMachineStatus;
  definition: string;
  roleArn: string;
  type: stateMachine.StateMachineType;
  creationDate: Date;
  loggingConfiguration: {
    level: stateMachine.StateMachineLoggingConfigurationLevel;
    includeExecutionData: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup?: { logGroupArn?: string } }>;
  };
  tracingConfiguration: { enabled: boolean };
  label?: string;
  revisionId?: string;
  description?: string;
  encryptionConfiguration:
    | { type: "AWS_OWNED_KEY" }
    | {
        kmsKeyId: string;
        kmsDataKeyReusePeriodSeconds?: number;
        type: "CUSTOMER_MANAGED_KMS_KEY";
      };
  variableReferences?: Record<string, Array<string>>;
};

/** The input of the method `listStateMachines`. */
export type ListStateMachinesInput = {
  maxResults?: number;
  nextToken?: string;
};

/** What the method `listStateMachines` returns. */
export type ListStateMachinesOutput = {
  stateMachines: Array<{
    stateMachineArn: string;
    name: string;
    type: stateMachine.StateMachineType;
    creationDate: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `updateStateMachine`. */
export type UpdateStateMachineInput =
  | {
      stateMachineArn: string;
      definition: string;
      roleArn?: string;
      loggingConfiguration?: {
        level?: stateMachine.StateMachineLoggingConfigurationLevel;
        includeExecutionData?: boolean;
        destinations?: Array<{
          cloudWatchLogsLogGroup?: { logGroupArn?: string };
        }>;
      };
      tracingConfiguration?: { enabled?: boolean };
      publish?: boolean;
      versionDescription?: string;
      encryptionConfiguration?:
        | { type: "AWS_OWNED_KEY" }
        | {
            kmsKeyId: string;
            kmsDataKeyReusePeriodSeconds?: number;
            type: "CUSTOMER_MANAGED_KMS_KEY";
          };
    }
  | {
      stateMachineArn: string;
      definition?: string;
      roleArn: string;
      loggingConfiguration?: {
        level?: stateMachine.StateMachineLoggingConfigurationLevel;
        includeExecutionData?: boolean;
        destinations?: Array<{
          cloudWatchLogsLogGroup?: { logGroupArn?: string };
        }>;
      };
      tracingConfiguration?: { enabled?: boolean };
      publish?: boolean;
      versionDescription?: string;
      encryptionConfiguration?:
        | { type: "AWS_OWNED_KEY" }
        | {
            kmsKeyId: string;
            kmsDataKeyReusePeriodSeconds?: number;
            type: "CUSTOMER_MANAGED_KMS_KEY";
          };
    }
  | {
      stateMachineArn: string;
      definition?: string;
      roleArn?: string;
      loggingConfiguration: {
        level?: stateMachine.StateMachineLoggingConfigurationLevel;
        includeExecutionData?: boolean;
        destinations?: Array<{
          cloudWatchLogsLogGroup?: { logGroupArn?: string };
        }>;
      };
      tracingConfiguration?: { enabled?: boolean };
      publish?: boolean;
      versionDescription?: string;
      encryptionConfiguration?:
        | { type: "AWS_OWNED_KEY" }
        | {
            kmsKeyId: string;
            kmsDataKeyReusePeriodSeconds?: number;
            type: "CUSTOMER_MANAGED_KMS_KEY";
          };
    }
  | {
      stateMachineArn: string;
      definition?: string;
      roleArn?: string;
      loggingConfiguration?: {
        level?: stateMachine.StateMachineLoggingConfigurationLevel;
        includeExecutionData?: boolean;
        destinations?: Array<{
          cloudWatchLogsLogGroup?: { logGroupArn?: string };
        }>;
      };
      tracingConfiguration: { enabled?: boolean };
      publish?: boolean;
      versionDescription?: string;
      encryptionConfiguration?:
        | { type: "AWS_OWNED_KEY" }
        | {
            kmsKeyId: string;
            kmsDataKeyReusePeriodSeconds?: number;
            type: "CUSTOMER_MANAGED_KMS_KEY";
          };
    };

/** What the method `updateStateMachine` returns. */
export type UpdateStateMachineOutput = {
  updateDate: Date;
  revisionId?: string;
  stateMachineVersionArn?: string;
};

/** The input of the method `deleteStateMachine`. */
export type DeleteStateMachineInput = { stateMachineArn: string };

/** What the method `deleteStateMachine` returns. */
export type DeleteStateMachineOutput = {};

/** The input of the method `listTagsForResource`. */
export type ListTagsForResourceInput = { resourceArn: string };

/** What the method `listTagsForResource` returns. */
export type ListTagsForResourceOutput = {
  tags: Array<{ key?: string; value?: string }>;
};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  resourceArn: string;
  tags: Array<{ key: string; value: string }>;
};

/** What the method `tagResource` returns. */
export type TagResourceOutput = {};

/** The input of the method `untagResource`. */
export type UntagResourceInput = {
  resourceArn: string;
  tagKeys: Array<string>;
};

/** What the method `untagResource` returns. */
export type UntagResourceOutput = {};

/** The input of the method `validateStateMachineDefinition`. */
export type ValidateStateMachineDefinitionInput = {
  definition: string;
  type?: stateMachine.StateMachineType;
  severity?: "ERROR" | "WARNING";
  maxResults?: number;
};

/** What the method `validateStateMachineDefinition` returns. */
export type ValidateStateMachineDefinitionOutput = {
  result: "OK" | "FAIL";
  diagnostics: Array<{
    severity: "ERROR" | "WARNING";
    code: string;
    message: string;
    location?: string;
  }>;
  truncated: boolean;
};

/** The input of the method `testState`. */
export type TestStateInput = {
  definition: string;
  roleArn?: string;
  input?: string;
  inspectionLevel?: "INFO" | "DEBUG" | "TRACE";
  revealSecrets?: boolean;
  variables?: string;
  stateName?: string;
  mock?: {
    result?: string;
    errorOutput?: { error?: string; cause?: string };
    fieldValidationMode?: "STRICT" | "PRESENT" | "NONE";
  };
  context?: string;
  stateConfiguration?: {
    retrierRetryCount?: number;
    errorCausedByState?: string;
    mapIterationFailureCount?: number;
    mapItemReaderData?: string;
  };
};

/** What the method `testState` returns. */
export type TestStateOutput = {
  output?: string;
  error?: string;
  cause?: string;
  inspectionData?: {
    input?: string;
    afterArguments?: string;
    afterInputPath?: string;
    afterParameters?: string;
    result?: string;
    afterResultSelector?: string;
    afterResultPath?: string;
    request?: {
      protocol?: string;
      method?: string;
      url?: string;
      headers?: string;
      body?: string;
    };
    response?: {
      protocol?: string;
      statusCode?: string;
      statusMessage?: string;
      headers?: string;
      body?: string;
    };
    variables?: string;
    errorDetails?: {
      catchIndex?: number;
      retryIndex?: number;
      retryBackoffIntervalSeconds?: number;
    };
    afterItemsPath?: string;
    afterItemSelector?: string;
    afterItemBatcher?: string;
    afterItemsPointer?: string;
    toleratedFailureCount?: number;
    toleratedFailurePercentage?: number;
    maxConcurrency?: number;
  };
  nextState?: string;
  status: "SUCCEEDED" | "FAILED" | "RETRIABLE" | "CAUGHT_ERROR";
};

/**
 * Builds the `stateMachineArn` of the Step Functions state machine,
 * which DescribeStateMachine, ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:states:{region}:{account}:stateMachine:{name}`.
 */
export function stateMachineArn(values: {
  region: string;
  account: string;
  name: string;
}): string {
  return `arn:aws:states:${values.region}:${values.account}:stateMachine:${values.name}`;
}

/**
 * Builds the `stateMachineArn` of the Step Functions state machine version,
 * which DescribeStateMachine takes:
 * `{stateMachineVersionArn}`.
 */
export function versionForDescribe(values: {
  stateMachineVersionArn: string;
}): string {
  return `${values.stateMachineVersionArn}`;
}

/**
 * Builds the `stateMachineArn` of the Step Functions state machine,
 * which DescribeStateMachine takes:
 * `arn:aws:states:{region}:{account}:stateMachine:{name}/{label}`.
 */
export function mapStateArn(values: {
  region: string;
  account: string;
  name: string;
  label: string;
}): string {
  return `arn:aws:states:${values.region}:${values.account}:stateMachine:${values.name}/${values.label}`;
}

/**
 * Builds the `resourceArn` of the Step Functions activity,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:states:{region}:{account}:activity:{name}`.
 */
export function activityArn(values: {
  region: string;
  account: string;
  name: string;
}): string {
  return `arn:aws:states:${values.region}:${values.account}:activity:${values.name}`;
}

const method = serviceMethod("sfn");

/**
 * A client of AWS Step Functions, such as `new StepFunctions({ region })`. It sends each
 * call with the AWS SDK v3's `SFNClient`. A method returns the SDK's
 * response as it is, so it also has the SDK's `$metadata`, which its type
 * leaves out. A failed call throws its own `AwsError`, of the class of
 * the kind of the call's blueprint error that it matched, such as
 * `AwsNotFoundError`, or an `AwsNetworkError` when no answer arrived.
 * The error has the SDK's error as its `cause`, the blueprint error,
 * which `matchError` reads, and the details of the call, which
 * `errorMetadata` reads. A call that its signal stops throws an
 * `AwsCancelledError`. A call without credentials throws the error of
 * the client's credentials function, or the SDK's own when it finds none,
 * as it is.
 */
export class StepFunctions extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new SFNClient(sdkOptions(options)), options);
  }

  /** `CreateActivity` */
  readonly createActivity = method<
    CreateActivityInput,
    CreateActivityOutput,
    Errors<"createActivity">
  >(
    this,
    "CreateActivity",
    errors.createActivity,
    (input) => new CreateActivityCommand(input),
  );

  /** `DescribeActivity` */
  readonly describeActivity = method<
    DescribeActivityInput,
    DescribeActivityOutput,
    Errors<"describeActivity">
  >(
    this,
    "DescribeActivity",
    errors.describeActivity,
    (input) => new DescribeActivityCommand(input),
  );

  /** `ListActivities` */
  readonly listActivities = method<
    ListActivitiesInput,
    ListActivitiesOutput,
    Errors<"listActivities">
  >(
    this,
    "ListActivities",
    errors.listActivities,
    (input) => new ListActivitiesCommand(input),
  );

  /** `DeleteActivity` */
  readonly deleteActivity = method<
    DeleteActivityInput,
    DeleteActivityOutput,
    Errors<"deleteActivity">
  >(
    this,
    "DeleteActivity",
    errors.deleteActivity,
    (input) => new DeleteActivityCommand(input),
  );

  /** `GetActivityTask` */
  readonly getActivityTask = method<
    GetActivityTaskInput,
    GetActivityTaskOutput,
    Errors<"getActivityTask">
  >(
    this,
    "GetActivityTask",
    errors.getActivityTask,
    (input) => new GetActivityTaskCommand(input),
  );

  /** `StartExecution` */
  readonly startExecution = method<
    StartExecutionInput,
    StartExecutionOutput,
    Errors<"startExecution">
  >(
    this,
    "StartExecution",
    errors.startExecution,
    (input) => new StartExecutionCommand(input),
  );

  /** `StartSyncExecution` */
  readonly startSyncExecution = method<
    StartSyncExecutionInput,
    StartSyncExecutionOutput,
    Errors<"startSyncExecution">
  >(
    this,
    "StartSyncExecution",
    errors.startSyncExecution,
    (input) => new StartSyncExecutionCommand(input),
  );

  /** `DescribeExecution` */
  readonly describeExecution = method<
    DescribeExecutionInput,
    DescribeExecutionOutput,
    Errors<"describeExecution">
  >(
    this,
    "DescribeExecution",
    errors.describeExecution,
    (input) => new DescribeExecutionCommand(input),
  );

  /** `DescribeStateMachineForExecution` */
  readonly describeStateMachineForExecution = method<
    DescribeStateMachineForExecutionInput,
    DescribeStateMachineForExecutionOutput,
    Errors<"describeStateMachineForExecution">
  >(
    this,
    "DescribeStateMachineForExecution",
    errors.describeStateMachineForExecution,
    (input) => new DescribeStateMachineForExecutionCommand(input),
  );

  /** `ListExecutions` */
  readonly listExecutions = method<
    ListExecutionsInput,
    ListExecutionsOutput,
    Errors<"listExecutions">
  >(
    this,
    "ListExecutions",
    errors.listExecutions,
    (input) => new ListExecutionsCommand(input),
  );

  /** `GetExecutionHistory` */
  readonly getExecutionHistory = method<
    GetExecutionHistoryInput,
    GetExecutionHistoryOutput,
    Errors<"getExecutionHistory">
  >(
    this,
    "GetExecutionHistory",
    errors.getExecutionHistory,
    (input) => new GetExecutionHistoryCommand(input),
  );

  /** `StopExecution` */
  readonly stopExecution = method<
    StopExecutionInput,
    StopExecutionOutput,
    Errors<"stopExecution">
  >(
    this,
    "StopExecution",
    errors.stopExecution,
    (input) => new StopExecutionCommand(input),
  );

  /** `RedriveExecution` */
  readonly redriveExecution = method<
    RedriveExecutionInput,
    RedriveExecutionOutput,
    Errors<"redriveExecution">
  >(
    this,
    "RedriveExecution",
    errors.redriveExecution,
    (input) => new RedriveExecutionCommand(input),
  );

  /** `SendTaskSuccess` */
  readonly sendTaskSuccess = method<
    SendTaskSuccessInput,
    SendTaskSuccessOutput,
    Errors<"sendTaskSuccess">
  >(
    this,
    "SendTaskSuccess",
    errors.sendTaskSuccess,
    (input) => new SendTaskSuccessCommand(input),
  );

  /** `SendTaskFailure` */
  readonly sendTaskFailure = method<
    SendTaskFailureInput,
    SendTaskFailureOutput,
    Errors<"sendTaskFailure">
  >(
    this,
    "SendTaskFailure",
    errors.sendTaskFailure,
    (input) => new SendTaskFailureCommand(input),
  );

  /** `SendTaskHeartbeat` */
  readonly sendTaskHeartbeat = method<
    SendTaskHeartbeatInput,
    SendTaskHeartbeatOutput,
    Errors<"sendTaskHeartbeat">
  >(
    this,
    "SendTaskHeartbeat",
    errors.sendTaskHeartbeat,
    (input) => new SendTaskHeartbeatCommand(input),
  );

  /** `DescribeMapRun` */
  readonly describeMapRun = method<
    DescribeMapRunInput,
    DescribeMapRunOutput,
    Errors<"describeMapRun">
  >(
    this,
    "DescribeMapRun",
    errors.describeMapRun,
    (input) => new DescribeMapRunCommand(input),
  );

  /** `ListMapRuns` */
  readonly listMapRuns = method<
    ListMapRunsInput,
    ListMapRunsOutput,
    Errors<"listMapRuns">
  >(
    this,
    "ListMapRuns",
    errors.listMapRuns,
    (input) => new ListMapRunsCommand(input),
  );

  /** `UpdateMapRun` */
  readonly updateMapRun = method<
    UpdateMapRunInput,
    UpdateMapRunOutput,
    Errors<"updateMapRun">
  >(
    this,
    "UpdateMapRun",
    errors.updateMapRun,
    (input) => new UpdateMapRunCommand(input),
  );

  /** `CreateStateMachineAlias` */
  readonly createStateMachineAlias = method<
    CreateStateMachineAliasInput,
    CreateStateMachineAliasOutput,
    Errors<"createStateMachineAlias">
  >(
    this,
    "CreateStateMachineAlias",
    errors.createStateMachineAlias,
    (input) =>
      new CreateStateMachineAliasCommand({
        ...input,
        routingConfiguration: input.routingConfiguration?.map((route) => ({
          ...route,
          weight: route.weight,
        })),
      }),
  );

  /** `DescribeStateMachineAlias` */
  readonly describeStateMachineAlias = method<
    DescribeStateMachineAliasInput,
    DescribeStateMachineAliasOutput,
    Errors<"describeStateMachineAlias">
  >(
    this,
    "DescribeStateMachineAlias",
    errors.describeStateMachineAlias,
    (input) => new DescribeStateMachineAliasCommand(input),
  );

  /** `ListStateMachineAliases` */
  readonly listStateMachineAliases = method<
    ListStateMachineAliasesInput,
    ListStateMachineAliasesOutput,
    Errors<"listStateMachineAliases">
  >(
    this,
    "ListStateMachineAliases",
    errors.listStateMachineAliases,
    (input) => new ListStateMachineAliasesCommand(input),
  );

  /** `UpdateStateMachineAlias` */
  readonly updateStateMachineAlias = method<
    UpdateStateMachineAliasInput,
    UpdateStateMachineAliasOutput,
    Errors<"updateStateMachineAlias">
  >(
    this,
    "UpdateStateMachineAlias",
    errors.updateStateMachineAlias,
    (input) =>
      new UpdateStateMachineAliasCommand({
        ...input,
        routingConfiguration: input.routingConfiguration?.map((route) => ({
          ...route,
          weight: route.weight,
        })),
      }),
  );

  /** `DeleteStateMachineAlias` */
  readonly deleteStateMachineAlias = method<
    DeleteStateMachineAliasInput,
    DeleteStateMachineAliasOutput,
    Errors<"deleteStateMachineAlias">
  >(
    this,
    "DeleteStateMachineAlias",
    errors.deleteStateMachineAlias,
    (input) => new DeleteStateMachineAliasCommand(input),
  );

  /** `PublishStateMachineVersion` */
  readonly publishStateMachineVersion = method<
    PublishStateMachineVersionInput,
    PublishStateMachineVersionOutput,
    Errors<"publishStateMachineVersion">
  >(
    this,
    "PublishStateMachineVersion",
    errors.publishStateMachineVersion,
    (input) => new PublishStateMachineVersionCommand(input),
  );

  /** `ListStateMachineVersions` */
  readonly listStateMachineVersions = method<
    ListStateMachineVersionsInput,
    ListStateMachineVersionsOutput,
    Errors<"listStateMachineVersions">
  >(
    this,
    "ListStateMachineVersions",
    errors.listStateMachineVersions,
    (input) => new ListStateMachineVersionsCommand(input),
  );

  /** `DeleteStateMachineVersion` */
  readonly deleteStateMachineVersion = method<
    DeleteStateMachineVersionInput,
    DeleteStateMachineVersionOutput,
    Errors<"deleteStateMachineVersion">
  >(
    this,
    "DeleteStateMachineVersion",
    errors.deleteStateMachineVersion,
    (input) => new DeleteStateMachineVersionCommand(input),
  );

  /** `CreateStateMachine` */
  readonly createStateMachine = method<
    CreateStateMachineInput,
    CreateStateMachineOutput,
    Errors<"createStateMachine">
  >(
    this,
    "CreateStateMachine",
    errors.createStateMachine,
    (input) => new CreateStateMachineCommand(input),
  );

  /** `DescribeStateMachine` */
  readonly describeStateMachine = method<
    DescribeStateMachineInput,
    DescribeStateMachineOutput,
    Errors<"describeStateMachine">
  >(
    this,
    "DescribeStateMachine",
    errors.describeStateMachine,
    (input) => new DescribeStateMachineCommand(input),
  );

  /** `ListStateMachines` */
  readonly listStateMachines = method<
    ListStateMachinesInput,
    ListStateMachinesOutput,
    Errors<"listStateMachines">
  >(
    this,
    "ListStateMachines",
    errors.listStateMachines,
    (input) => new ListStateMachinesCommand(input),
  );

  /** `UpdateStateMachine` */
  readonly updateStateMachine = method<
    UpdateStateMachineInput,
    UpdateStateMachineOutput,
    Errors<"updateStateMachine">
  >(
    this,
    "UpdateStateMachine",
    errors.updateStateMachine,
    (input) => new UpdateStateMachineCommand(input),
  );

  /** `DeleteStateMachine` */
  readonly deleteStateMachine = method<
    DeleteStateMachineInput,
    DeleteStateMachineOutput,
    Errors<"deleteStateMachine">
  >(
    this,
    "DeleteStateMachine",
    errors.deleteStateMachine,
    (input) => new DeleteStateMachineCommand(input),
  );

  /** `ListTagsForResource` */
  readonly listTagsForResource = method<
    ListTagsForResourceInput,
    ListTagsForResourceOutput,
    Errors<"listTagsForResource">
  >(
    this,
    "ListTagsForResource",
    errors.listTagsForResource,
    (input) => new ListTagsForResourceCommand(input),
  );

  /** `TagResource` */
  readonly tagResource = method<
    TagResourceInput,
    TagResourceOutput,
    Errors<"tagResource">
  >(
    this,
    "TagResource",
    errors.tagResource,
    (input) => new TagResourceCommand(input),
  );

  /** `UntagResource` */
  readonly untagResource = method<
    UntagResourceInput,
    UntagResourceOutput,
    Errors<"untagResource">
  >(
    this,
    "UntagResource",
    errors.untagResource,
    (input) => new UntagResourceCommand(input),
  );

  /** `ValidateStateMachineDefinition` */
  readonly validateStateMachineDefinition = method<
    ValidateStateMachineDefinitionInput,
    ValidateStateMachineDefinitionOutput,
    Errors<"validateStateMachineDefinition">
  >(
    this,
    "ValidateStateMachineDefinition",
    errors.validateStateMachineDefinition,
    (input) => new ValidateStateMachineDefinitionCommand(input),
  );

  /** `TestState` */
  readonly testState = method<
    TestStateInput,
    TestStateOutput,
    Errors<"testState">
  >(
    this,
    "TestState",
    errors.testState,
    (input) => new TestStateCommand(input),
  );
}
