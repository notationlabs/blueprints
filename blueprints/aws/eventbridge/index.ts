// Generated from the blueprints of aws/eventbridge by `pok generate`. Do not edit.

import {
  EventBridgeClient,
  CreateEventBusCommand,
  DescribeEventBusCommand,
  UpdateEventBusCommand,
  DeleteEventBusCommand,
  ListEventBusesCommand,
  TagResourceCommand,
  UntagResourceCommand,
  ListTagsForResourceCommand,
  PutRuleCommand,
  DescribeRuleCommand,
  EnableRuleCommand,
  DisableRuleCommand,
  DeleteRuleCommand,
  ListRulesCommand,
  PutTargetsCommand,
  RemoveTargetsCommand,
  ListTargetsByRuleCommand,
} from "@aws-sdk/client-eventbridge";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as eventBus from "./event-bus.ts";
import type * as rule from "./rule.ts";
import type * as target from "./target.ts";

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
  createEventBus: [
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
        "1 validation error detected: Value '{Name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 256",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "{count} validation error{s} detected: {other}Value '{Name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [/\\.\\-_A-Za-z0-9]+",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Event bus name must not contain '/'.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "EventBus name starting with 'aws.' is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{EventSourceName}' at 'eventSourceName' failed to satisfy constraint: Member must satisfy regular expression pattern: aws\\.partner(/[\\.\\-_A-Za-z0-9]+){2,}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Event bus name must match event source name.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Description}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 512",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {alias_arn} is not valid. Reason: Provided Arn is not in correct format.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter {what} (Service: Kms, {details}) is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {Arn} is not valid. Reason: Provided Arn is not in correct format.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter IncludeDetail is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter Level is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Key}' at 'tags.{n}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Add/Remove system tags is not allowed.",
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event source {EventSourceName} does not exist.",
    },
    {
      kind: "already exists",
      code: "ResourceAlreadyExistsException",
      status: 400,
      message: "Event bus {Name} already exists.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ValidationException",
      status: 400,
      message:
        "The request exceeds the maximum number of tags allowed per resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {parameter} is not valid. Reason: User: {principal} is not authorized to perform: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message:
        "Access to call kms:GenerateDataKey is denied. Reason: events.amazonaws.com is not authorized to perform: kms:GenerateDataKey on {key_arn} because {reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InternalFailure",
      status: 500,
      message: "UnknownError",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "LimitExceededException" },
    { kind: "invalid input", code: "InvalidStateException" },
    { kind: "refused", code: "OperationDisabledException" },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  describeEventBus: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {Name} does not exist.",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  updateEventBus: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{arn}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [/\\.\\-_A-Za-z0-9]+",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Description}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 512",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {alias_arn} is not valid. Reason: Provided Arn is not in correct format.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter {what} (Service: Kms, {details}) is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter DeadLetterConfig.Arn is not valid. Reason: Provide a valid SQS queue ARN, or an empty string to remove the dead-letter queue configuration.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {Arn} is not valid. Reason: Provided Arn is not in correct format.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter IncludeDetail is not valid.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter Level is not valid.",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {Name} does not exist.",
    },
    {
      kind: "permission",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {parameter} is not valid. Reason: User: {principal} is not authorized to perform: {details}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message:
        "Access to call kms:GenerateDataKey is denied. Reason: events.amazonaws.com is not authorized to perform: kms:GenerateDataKey on {key_arn} because {reason}",
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "OperationDisabledException" },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  deleteEventBus: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{arn}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [/\\.\\-_A-Za-z0-9]+",
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "EventBus can't be deleted since it has rules.",
      callMayHaveApplied: false,
    },
    { kind: "refused" },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  listEventBuses: [
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Key}' at 'tags.{n}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Add/Remove system tags is not allowed.",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {Name} does not exist.",
    },
    {
      kind: "quota",
      code: "ValidationException",
      status: 400,
      message:
        "The request exceeds the maximum number of tags allowed per resource.",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  untagResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Key}' at 'tags.{n}.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Add/Remove system tags is not allowed.",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {Name} does not exist.",
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  listTagsForResource: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {Name} does not exist.",
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
  ],
  putRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter(s) EventPattern or ScheduleExpression must be specified.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{EventPattern}' at 'eventPattern' failed to satisfy constraint: Member must have length less than or equal to 4096",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter ScheduleExpression is not valid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "ScheduleExpression is supported only on the default event bus.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{State}' at 'state' failed to satisfy constraint: Member must satisfy enum value set: [ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS, ENABLED, DISABLED]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Description}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 512",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Provided role '{RoleArn}' cannot be assumed by principal 'events.amazonaws.com'.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {RoleArn} is not valid. Reason: Provided Arn is not in correct format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {EventBusName} does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidEventPatternException",
      status: 400,
      message: "Event pattern is not valid. Reason: {reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "InvalidEventPatternException",
      status: 400,
      message:
        "Parameter EventPattern for rule {Name} exceeds limit of {limit}.",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "quota", code: "LimitExceededException" },
    { kind: "refused", code: "ManagedRuleException" },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  describeRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Rule {Name} does not exist on EventBus {EventBusName}.",
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  enableRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{State}' at 'state' failed to satisfy constraint: Member must satisfy enum value set: [ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS, ENABLED, DISABLED]",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Rule {Name} does not exist on EventBus {EventBusName}.",
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "refused", code: "ManagedRuleException" },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  disableRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{State}' at 'state' failed to satisfy constraint: Member must satisfy enum value set: [ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS, ENABLED, DISABLED]",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Rule {Name} does not exist on EventBus {EventBusName}.",
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "refused", code: "ManagedRuleException" },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  deleteRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Rule can't be deleted since it has targets.",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "refused", code: "ManagedRuleException" },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  listRules: [
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  putTargets: [
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Event bus {EventBusName} does not exist.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Id}' at 'targets.1.member.id' failed to satisfy constraint: Member must have length less than or equal to 64",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Id}' at 'targets.1.member.id' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter targets is not valid. Reason: More than one target with Id '{Id}' is provided.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {Arn} is not valid. Reason: Provided Arn is not in correct format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "RoleArn is required for target {Arn}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Rule {Rule} does not have RoleArn assigned to invoke target {Arn}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Source EventBus and Target EventBus must not be the same.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "Access to the resource {Arn} is denied. Reason: EventBus does not exist or its policy does not allow this operation.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "{service} is not a supported service for a target.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "Access to the resource {Arn} is denied. Reason: Adding cross-region target is not permitted.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) SqsParameters must be specified for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) EcsParameters must be specified for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter(s) BatchParameters must be specified for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter {RoleArn} is not valid. Reason: Provided Arn is not in correct format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Only one of Input, InputPath, or InputTransformer must be provided for target {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "JSON syntax error in input for target {Id}: {detail}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{Input}' at 'targets.1.member.input' failed to satisfy constraint: Member must have length less than or equal to 8192",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "InputPath for target {Id} is invalid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{InputPath}' at 'targets.1.member.inputPath' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{InputPathsMap}' at 'targets.1.member.inputTransformer.inputPathsMap' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [A-Za-z0-9\\_\\-]+]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{InputPathsMap}' at 'targets.1.member.inputTransformer.inputPathsMap' failed to satisfy constraint: Member must have length less than or equal to 100",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Invalid InputTemplate for target {Id} : {detail}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "InputTemplate for target {Id} contains invalid placeholder {name}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '' at 'targets.1.member.inputTransformer.inputTemplate' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Kinesis Parameters for target {Id} is invalid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter RunCommandParameters is not valid for target {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) EcsParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) BatchParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) MessageGroupId not valid for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{MessageGroupId}' at 'targets.1.member.sqsParameters.messageGroupId' failed to satisfy constraint: Member must have length less than or equal to 100",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) HttpParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter(s) not valid for target {Id}. Reason: Parameter 'PathParameterValues'. The number of path parameter values provided does not match the number of path parameters required by the invoke URL path ('{path}'). Provided '{provided}' expected '{expected}'.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter(s) RedshiftDataParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter(s) SageMakerPipelineParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter null is not valid. Reason: Provided Arn is not in correct format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "lambda is not supported as a dead letter resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "SQS FIFO is not supported by Dead Letter Queues.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At least one Retry Policy property is required.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'targets.1.member.retryPolicy.maximumRetryAttempts' failed to satisfy constraint: Member must have value greater than or equal to 0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'targets.1.member.retryPolicy.maximumRetryAttempts' failed to satisfy constraint: Member must have value less than or equal to 185",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'targets.1.member.retryPolicy.maximumEventAgeInSeconds' failed to satisfy constraint: Member must have value greater than or equal to 60",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'targets.1.member.retryPolicy.maximumEventAgeInSeconds' failed to satisfy constraint: Member must have value less than or equal to 86400",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Parameter(s) AppSyncParameters not supported for target: {Id}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At most 10 targets allowed for each request.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Rule {Rule} does not exist on EventBus {EventBusName}.",
    },
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 400,
      message: "The requested resource exceeds the maximum number allowed.",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "refused", code: "ManagedRuleException" },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  removeTargets: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '[{Id}]' at 'ids' failed to satisfy constraint: Member must satisfy constraint: [Member must have length less than or equal to 64, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter ids is not valid. Reason: Duplicate target Id '{Id}' is provided.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At most 10 targets allowed for each request.",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "ConcurrentModificationException" },
    { kind: "refused", code: "ManagedRuleException" },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
  listTargetsByRule: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At most 10 targets allowed for each request.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 400 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "InternalException" },
    { kind: "retry", code: "ThrottlingException", status: 400 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createEventBus`. */
export type CreateEventBusInput = {
  Name: string;
  EventSourceName?: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn: string };
  LogConfig?: {
    IncludeDetail: eventBus.EventBusLogConfigIncludeDetail;
    Level: eventBus.EventBusLogConfigLevel;
  };
  Tags?: Array<{ Key: string; Value: string }>;
};

/** What the method `createEventBus` returns. */
export type CreateEventBusOutput = {
  EventBusArn: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn: string };
  LogConfig?: {
    IncludeDetail: eventBus.EventBusLogConfigIncludeDetail;
    Level: eventBus.EventBusLogConfigLevel;
  };
};

/** The input of the method `describeEventBus`. */
export type DescribeEventBusInput = { Name?: string };

/** What the method `describeEventBus` returns. */
export type DescribeEventBusOutput = {
  Name: string;
  Arn: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn: string };
  LogConfig?: {
    IncludeDetail: eventBus.EventBusLogConfigIncludeDetail;
    Level: eventBus.EventBusLogConfigLevel;
  };
  Policy?: string;
  CreationTime: Date;
  LastModifiedTime: Date;
  ManagedBy?: string;
};

/** The input of the method `updateEventBus`. */
export type UpdateEventBusInput = {
  Name?: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn: string };
  LogConfig?: {
    IncludeDetail: eventBus.EventBusLogConfigIncludeDetail;
    Level: eventBus.EventBusLogConfigLevel;
  };
};

/** What the method `updateEventBus` returns. */
export type UpdateEventBusOutput = {
  Arn: string;
  Name: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn: string };
  LogConfig?: {
    IncludeDetail: eventBus.EventBusLogConfigIncludeDetail;
    Level: eventBus.EventBusLogConfigLevel;
  };
};

/** The input of the method `deleteEventBus`. */
export type DeleteEventBusInput = { Name: string };

/** What the method `deleteEventBus` returns. */
export type DeleteEventBusOutput = {};

/** The input of the method `listEventBuses`. */
export type ListEventBusesInput = {
  NamePrefix?: string;
  NextToken?: string;
  Limit?: number;
};

/** What the method `listEventBuses` returns. */
export type ListEventBusesOutput = {
  EventBuses: Array<{
    Name: string;
    Arn: string;
    Description?: string;
    Policy?: string;
    CreationTime: Date;
    LastModifiedTime: Date;
    ManagedBy?: string;
  }>;
  NextToken?: string;
};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  ResourceARN: string;
  Tags: Array<{ Key: string; Value: string }>;
};

/** What the method `tagResource` returns. */
export type TagResourceOutput = {};

/** The input of the method `untagResource`. */
export type UntagResourceInput = {
  ResourceARN: string;
  TagKeys: Array<string>;
};

/** What the method `untagResource` returns. */
export type UntagResourceOutput = {};

/** The input of the method `listTagsForResource`. */
export type ListTagsForResourceInput = { ResourceARN: string };

/** What the method `listTagsForResource` returns. */
export type ListTagsForResourceOutput = {
  Tags: Array<{ Key?: string; Value?: string }>;
};

/** The input of the method `putRule`. */
export type PutRuleInput = {
  Name: string;
  EventBusName?: string;
  EventPattern?: string;
  ScheduleExpression?: string;
  State?: rule.RuleState;
  Description?: string;
  RoleArn?: string;
  Tags?: Array<{ Key: string; Value: string }>;
};

/** What the method `putRule` returns. */
export type PutRuleOutput = { RuleArn: string };

/** The input of the method `describeRule`. */
export type DescribeRuleInput = { Name: string; EventBusName?: string };

/** What the method `describeRule` returns. */
export type DescribeRuleOutput = {
  Name: string;
  Arn: string;
  EventPattern?: string;
  ScheduleExpression?: string;
  State: rule.RuleState;
  Description?: string;
  RoleArn?: string;
  ManagedBy?: string;
  EventBusName: string;
  CreatedBy: string;
};

/** The input of the method `enableRule`. */
export type EnableRuleInput = { Name: string; EventBusName?: string };

/** What the method `enableRule` returns. */
export type EnableRuleOutput = {};

/** The input of the method `disableRule`. */
export type DisableRuleInput = { Name: string; EventBusName?: string };

/** What the method `disableRule` returns. */
export type DisableRuleOutput = {};

/** The input of the method `deleteRule`. */
export type DeleteRuleInput = {
  Name: string;
  EventBusName?: string;
  Force?: boolean;
};

/** What the method `deleteRule` returns. */
export type DeleteRuleOutput = {};

/** The input of the method `listRules`. */
export type ListRulesInput = {
  NamePrefix?: string;
  EventBusName?: string;
  NextToken?: string;
  Limit?: number;
};

/** What the method `listRules` returns. */
export type ListRulesOutput = {
  Rules: Array<{
    Name: string;
    Arn: string;
    EventPattern?: string;
    State: rule.RuleState;
    Description?: string;
    ScheduleExpression?: string;
    RoleArn?: string;
    ManagedBy?: string;
    EventBusName: string;
  }>;
  NextToken?: string;
};

/** The input of the method `putTargets`. */
export type PutTargetsInput = {
  Rule: string;
  EventBusName?: string;
  Targets: Array<{
    Id: string;
    Arn: string;
    RoleArn?: string;
    Input?: string;
    InputPath?: string;
    InputTransformer?: {
      InputPathsMap?: Record<string, string>;
      InputTemplate: string;
    };
    KinesisParameters?: { PartitionKeyPath: string };
    RunCommandParameters?: {
      RunCommandTargets: Array<{ Key: string; Values: Array<string> }>;
    };
    EcsParameters?: {
      TaskDefinitionArn: string;
      TaskCount?: number;
      LaunchType?: target.TargetEcsParametersLaunchType;
      NetworkConfiguration?: {
        awsvpcConfiguration?: {
          Subnets: Array<string>;
          SecurityGroups?: Array<string>;
          AssignPublicIp?: target.TargetEcsParametersNetworkConfigurationAwsvpcConfigurationAssignPublicIp;
        };
      };
      PlatformVersion?: string;
      Group?: string;
      CapacityProviderStrategy?: Array<{
        capacityProvider: string;
        weight?: number;
        base?: number;
      }>;
      EnableECSManagedTags?: boolean;
      EnableExecuteCommand?: boolean;
      PlacementConstraints?: Array<{
        type?: target.TargetEcsParametersPlacementConstraintsType;
        expression?: string;
      }>;
      PlacementStrategy?: Array<{
        type?: target.TargetEcsParametersPlacementStrategyType;
        field?: string;
      }>;
      PropagateTags?: target.TargetEcsParametersPropagateTags;
      ReferenceId?: string;
      Tags?: Array<{ Key: string; Value: string }>;
    };
    BatchParameters?: {
      JobDefinition: string;
      JobName: string;
      ArrayProperties?: { Size?: number };
      RetryStrategy?: { Attempts?: number };
    };
    SqsParameters?: { MessageGroupId?: string };
    HttpParameters?: {
      PathParameterValues?: Array<string>;
      HeaderParameters?: Record<string, string>;
      QueryStringParameters?: Record<string, string>;
    };
    RedshiftDataParameters?: {
      SecretManagerArn?: string;
      Database: string;
      DbUser?: string;
      Sql?: string;
      StatementName?: string;
      WithEvent?: boolean;
      Sqls?: Array<string>;
    };
    SageMakerPipelineParameters?: {
      PipelineParameterList?: Array<{ Name: string; Value: string }>;
    };
    DeadLetterConfig?: { Arn: string };
    RetryPolicy?: {
      MaximumRetryAttempts?: number;
      MaximumEventAgeInSeconds?: number;
    };
    AppSyncParameters?: { GraphQLOperation?: string };
  }>;
};

/** What the method `putTargets` returns. */
export type PutTargetsOutput = {
  FailedEntryCount: number;
  FailedEntries: Array<{
    TargetId: string;
    ErrorCode: string;
    ErrorMessage: string;
  }>;
};

/** The input of the method `removeTargets`. */
export type RemoveTargetsInput = {
  Rule: string;
  EventBusName?: string;
  Ids: Array<string>;
  Force?: boolean;
};

/** What the method `removeTargets` returns. */
export type RemoveTargetsOutput = {
  FailedEntryCount: number;
  FailedEntries: Array<{
    TargetId: string;
    ErrorCode: string;
    ErrorMessage: string;
  }>;
};

/** The input of the method `listTargetsByRule`. */
export type ListTargetsByRuleInput = {
  Rule: string;
  EventBusName?: string;
  NextToken?: string;
  Limit?: number;
};

/** What the method `listTargetsByRule` returns. */
export type ListTargetsByRuleOutput = {
  Targets: Array<{
    Id: string;
    Arn: string;
    RoleArn?: string;
    Input?: string;
    InputPath?: string;
    InputTransformer?: {
      InputPathsMap?: Record<string, string>;
      InputTemplate: string;
    };
    KinesisParameters?: { PartitionKeyPath: string };
    RunCommandParameters?: {
      RunCommandTargets: Array<{ Key: string; Values: Array<string> }>;
    };
    EcsParameters: {
      TaskDefinitionArn: string;
      TaskCount: number;
      LaunchType?: target.TargetEcsParametersLaunchType;
      NetworkConfiguration?: {
        awsvpcConfiguration?: {
          Subnets: Array<string>;
          SecurityGroups?: Array<string>;
          AssignPublicIp?: target.TargetEcsParametersNetworkConfigurationAwsvpcConfigurationAssignPublicIp;
        };
      };
      PlatformVersion?: string;
      Group?: string;
      CapacityProviderStrategy?: Array<{
        capacityProvider: string;
        weight?: number;
        base?: number;
      }>;
      EnableECSManagedTags: boolean;
      EnableExecuteCommand: boolean;
      PlacementConstraints?: Array<{
        type?: target.TargetEcsParametersPlacementConstraintsType;
        expression?: string;
      }>;
      PlacementStrategy?: Array<{
        type?: target.TargetEcsParametersPlacementStrategyType;
        field?: string;
      }>;
      PropagateTags?: target.TargetEcsParametersPropagateTags;
      ReferenceId?: string;
      Tags?: Array<{ Key: string; Value: string }>;
    };
    BatchParameters?: {
      JobDefinition: string;
      JobName: string;
      ArrayProperties?: { Size?: number };
      RetryStrategy?: { Attempts?: number };
    };
    SqsParameters?: { MessageGroupId?: string };
    HttpParameters?: {
      PathParameterValues?: Array<string>;
      HeaderParameters?: Record<string, string>;
      QueryStringParameters?: Record<string, string>;
    };
    RedshiftDataParameters?: {
      SecretManagerArn?: string;
      Database: string;
      DbUser?: string;
      Sql?: string;
      StatementName?: string;
      WithEvent?: boolean;
      Sqls?: Array<string>;
    };
    SageMakerPipelineParameters?: {
      PipelineParameterList?: Array<{ Name: string; Value: string }>;
    };
    DeadLetterConfig?: { Arn: string };
    RetryPolicy?: {
      MaximumRetryAttempts?: number;
      MaximumEventAgeInSeconds?: number;
    };
    AppSyncParameters?: { GraphQLOperation?: string };
  }>;
  NextToken?: string;
};

const method = serviceMethod("eventbridge");

/**
 * A client of AWS EventBridge, such as `new EventBridge({ region })`. It sends each
 * call with the AWS SDK v3's `EventBridgeClient`. A method returns the SDK's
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
export class EventBridge extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new EventBridgeClient(sdkOptions(options)), options);
  }

  /** `CreateEventBus` */
  readonly createEventBus = method<
    CreateEventBusInput,
    CreateEventBusOutput,
    Errors<"createEventBus">
  >(
    this,
    "CreateEventBus",
    errors.createEventBus,
    (input) => new CreateEventBusCommand(input),
  );

  /** `DescribeEventBus` */
  readonly describeEventBus = method<
    DescribeEventBusInput,
    DescribeEventBusOutput,
    Errors<"describeEventBus">
  >(
    this,
    "DescribeEventBus",
    errors.describeEventBus,
    (input) => new DescribeEventBusCommand(input),
  );

  /** `UpdateEventBus` */
  readonly updateEventBus = method<
    UpdateEventBusInput,
    UpdateEventBusOutput,
    Errors<"updateEventBus">
  >(
    this,
    "UpdateEventBus",
    errors.updateEventBus,
    (input) => new UpdateEventBusCommand(input),
  );

  /** `DeleteEventBus` */
  readonly deleteEventBus = method<
    DeleteEventBusInput,
    DeleteEventBusOutput,
    Errors<"deleteEventBus">
  >(
    this,
    "DeleteEventBus",
    errors.deleteEventBus,
    (input) => new DeleteEventBusCommand(input),
  );

  /** `ListEventBuses` */
  readonly listEventBuses = method<
    ListEventBusesInput,
    ListEventBusesOutput,
    Errors<"listEventBuses">
  >(
    this,
    "ListEventBuses",
    errors.listEventBuses,
    (input) => new ListEventBusesCommand(input),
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

  /** `PutRule` */
  readonly putRule = method<PutRuleInput, PutRuleOutput, Errors<"putRule">>(
    this,
    "PutRule",
    errors.putRule,
    (input) =>
      new PutRuleCommand({
        EventPattern: undefined,
        ScheduleExpression: undefined,
        ...input,
      }),
  );

  /** `DescribeRule` */
  readonly describeRule = method<
    DescribeRuleInput,
    DescribeRuleOutput,
    Errors<"describeRule">
  >(
    this,
    "DescribeRule",
    errors.describeRule,
    (input) => new DescribeRuleCommand(input),
  );

  /** `EnableRule` */
  readonly enableRule = method<
    EnableRuleInput,
    EnableRuleOutput,
    Errors<"enableRule">
  >(
    this,
    "EnableRule",
    errors.enableRule,
    (input) => new EnableRuleCommand(input),
  );

  /** `DisableRule` */
  readonly disableRule = method<
    DisableRuleInput,
    DisableRuleOutput,
    Errors<"disableRule">
  >(
    this,
    "DisableRule",
    errors.disableRule,
    (input) => new DisableRuleCommand(input),
  );

  /** `DeleteRule` */
  readonly deleteRule = method<
    DeleteRuleInput,
    DeleteRuleOutput,
    Errors<"deleteRule">
  >(
    this,
    "DeleteRule",
    errors.deleteRule,
    (input) => new DeleteRuleCommand(input),
  );

  /** `ListRules` */
  readonly listRules = method<
    ListRulesInput,
    ListRulesOutput,
    Errors<"listRules">
  >(
    this,
    "ListRules",
    errors.listRules,
    (input) => new ListRulesCommand(input),
  );

  /** `PutTargets` */
  readonly putTargets = method<
    PutTargetsInput,
    PutTargetsOutput,
    Errors<"putTargets">
  >(
    this,
    "PutTargets",
    errors.putTargets,
    (input) => new PutTargetsCommand(input),
  );

  /** `RemoveTargets` */
  readonly removeTargets = method<
    RemoveTargetsInput,
    RemoveTargetsOutput,
    Errors<"removeTargets">
  >(
    this,
    "RemoveTargets",
    errors.removeTargets,
    (input) => new RemoveTargetsCommand(input),
  );

  /** `ListTargetsByRule` */
  readonly listTargetsByRule = method<
    ListTargetsByRuleInput,
    ListTargetsByRuleOutput,
    Errors<"listTargetsByRule">
  >(
    this,
    "ListTargetsByRule",
    errors.listTargetsByRule,
    (input) => new ListTargetsByRuleCommand(input),
  );
}
