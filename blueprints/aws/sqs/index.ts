// Generated from the blueprints of aws/sqs by `pok generate`. Do not edit.

import {
  SQSClient,
  CreateQueueCommand,
  GetQueueUrlCommand,
  GetQueueAttributesCommand,
  SetQueueAttributesCommand,
  DeleteQueueCommand,
  ListQueuesCommand,
  TagQueueCommand,
  UntagQueueCommand,
  ListQueueTagsCommand,
} from "@aws-sdk/client-sqs";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as queue from "./queue.ts";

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
  createQueue: [
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value for parameter QueueName is invalid. Reason: Must specify a queue name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "The name of a FIFO queue can only include alphanumeric characters, hyphens, or underscores, must end with .fifo suffix and be 1 to 80 in length.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Queue name cannot be empty",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message: "Unknown Attribute FifoQueue.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter DelaySeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter MaximumMessageSize.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter MessageRetentionPeriod.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter ReceiveMessageWaitTimeSeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter VisibilityTimeout.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter Policy.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter Policy. Reason: Missing required field Resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {policy} for parameter Policy is invalid. Reason: Each statement in the policy should have exactly one resource..",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {action} for parameter ActionName is invalid. Reason: Please refer to the appropriate WSDL for a list of valid actions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Invalid value for maxReceiveCount: {count}, valid values are from 1 to 1000 both inclusive.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Redrive policy does not contain mandatory attribute: {attribute}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Only following attributes are supported: [maxReceiveCount, deadLetterTargetArn].",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter RedrivePolicy. Reason: Redrive policy is not a valid JSON map.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Invalid value for deadLetterTargetArn.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Dead-letter queue must be same type of queue as the source..",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value RedrivePolicy(maxReceiveCount={count}, deadLetterTargetArn={arn}) for parameter RedrivePolicy is invalid. Reason: The value for the dead-letter queue's RedriveAllowPolicy attribute prevents you from completing this request.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Dead letter target does not exist.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. The maximum number of source queue ARNs you can specify is 10.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. When you specify the byQueue permission type, you must also specify one or more sourceQueueArns values.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. One or more of the specified source queue ARNs are not valid ARNs.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. To specify one or more source queue ARNs, you must set redrivePermission to byQueue.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter RedriveAllowPolicy. Reason: Amazon SQS can't create the redrive allow policy, as it’s in an unsupported format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can use one type of server-side encryption (SSE) at one time. You can either enable KMS SSE or SQS SSE.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter KmsDataKeyReusePeriodSeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message: "Unknown Attribute ContentBasedDeduplication.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter {value}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can specify the DeduplicationScope only when FifoQueue is set to true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter DeduplicationScope. Reason: not a supported value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can specify the FifoThroughputLimit only when FifoQueue is set to true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter FifoThroughputLimit. Reason: not a supported value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter FifoThroughputLimit. Reason: To set FifoThroughputLimit to perMessageGroupId, the DeduplicationScope must be messageGroup.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Tag keys must be between 1 and 128 characters in length.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Tag values must be between 0 and 256 characters in length.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Tag keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Tag values may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        'Invalid System Tag: {key} must be prefixed with "aws:" in lowercase.',
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "QueueNameExists",
      status: 400,
      message:
        "A queue already exists with the same name and a different value for {difference}",
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "QueueDeletedRecently",
      status: 400,
      message:
        "You must wait 60 seconds after deleting a queue before you can create another with the same name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "InvalidParameterValue",
      status: 400,
      message: "Too many tags added for queue {queue_name}.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  getQueueUrl: [
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "permission",
      code: "QueueDoesNotExist",
      status: 400,
      message:
        "The specified queue does not exist or you do not have access to it.",
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  getQueueAttributes: [
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  setQueueAttributes: [
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter DelaySeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter MaximumMessageSize.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter MessageRetentionPeriod.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter ReceiveMessageWaitTimeSeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter VisibilityTimeout.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter Policy.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter Policy. Reason: Missing required field Resource.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {policy} for parameter Policy is invalid. Reason: Each statement in the policy should have exactly one resource..",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {action} for parameter ActionName is invalid. Reason: Please refer to the appropriate WSDL for a list of valid actions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Invalid value for maxReceiveCount: {count}, valid values are from 1 to 1000 both inclusive.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Redrive policy does not contain mandatory attribute: {attribute}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Only following attributes are supported: [maxReceiveCount, deadLetterTargetArn].",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter RedrivePolicy. Reason: Redrive policy is not a valid JSON map.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Invalid value for deadLetterTargetArn.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Dead-letter queue must be same type of queue as the source..",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value RedrivePolicy(maxReceiveCount={count}, deadLetterTargetArn={arn}) for parameter RedrivePolicy is invalid. Reason: The value for the dead-letter queue's RedriveAllowPolicy attribute prevents you from completing this request.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_policy} for parameter RedrivePolicy is invalid. Reason: Dead letter target does not exist.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. The maximum number of source queue ARNs you can specify is 10.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. When you specify the byQueue permission type, you must also specify one or more sourceQueueArns values.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. One or more of the specified source queue ARNs are not valid ARNs.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Value {redrive_allow_policy} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. To specify one or more source queue ARNs, you must set redrivePermission to byQueue.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter RedriveAllowPolicy. Reason: Amazon SQS can't create the redrive allow policy, as it’s in an unsupported format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can use one type of server-side encryption (SSE) at one time. You can either enable KMS SSE or SQS SSE.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter KmsDataKeyReusePeriodSeconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message: "Unknown Attribute ContentBasedDeduplication.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message: "Invalid value for the parameter ContentBasedDeduplication.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can specify the DeduplicationScope only when FifoQueue is set to true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter DeduplicationScope. Reason: not a supported value.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter FifoThroughputLimit. Reason: To set FifoThroughputLimit to perMessageGroupId, the DeduplicationScope must be messageGroup.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      message:
        "You can specify the FifoThroughputLimit only when FifoQueue is set to true.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      message:
        "Invalid value for the parameter FifoThroughputLimit. Reason: not a supported value.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeName",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidAttributeValue",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter {parameter}.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "OverLimit", status: 403 },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  deleteQueue: [
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  listQueues: [
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  tagQueue: [
    {
      kind: "invalid input",
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter Tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Tag keys must be between 1 and 128 characters in length.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Tag values must be between 0 and 256 characters in length.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Tag keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        "Tag values may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message: "Caller is an end user and not allowed to mutate system tags",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      message:
        'Invalid System Tag: {key} must be prefixed with "aws:" in lowercase.',
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValue",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "InvalidParameterValue",
      status: 400,
      message: "Too many tags added for queue {queue_name}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter {parameter}.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  untagQueue: [
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "invalid input",
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter {parameter}.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
  listQueueTags: [
    {
      kind: "not found",
      code: "QueueDoesNotExist",
      status: 400,
      message: "The specified queue does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
      message:
        "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {denied_action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "RequestThrottled", status: 403 },
    { kind: "invalid input", code: "InvalidAddress", status: 404 },
    { kind: "permission", code: "InvalidSecurity", status: 403 },
    { kind: "unknown", code: "UnsupportedOperation", status: 400 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createQueue`. */
export type CreateQueueInput = {
  QueueName: string;
  Attributes?: {
    FifoQueue?: queue.QueueFifoQueue;
    DelaySeconds?: string;
    MaximumMessageSize?: string;
    MessageRetentionPeriod?: string;
    Policy?: string;
    ReceiveMessageWaitTimeSeconds?: string;
    VisibilityTimeout?: string;
    RedrivePolicy?: string;
    RedriveAllowPolicy?: string;
    KmsMasterKeyId?: string;
    KmsDataKeyReusePeriodSeconds?: string;
    SqsManagedSseEnabled?: queue.QueueSqsManagedSseEnabled;
    ContentBasedDeduplication?: queue.QueueContentBasedDeduplication;
    DeduplicationScope?: queue.QueueDeduplicationScope;
    FifoThroughputLimit?: queue.QueueFifoThroughputLimit;
  };
  tags?: Record<string, string>;
};

/** What the method `createQueue` returns. */
export type CreateQueueOutput = { QueueUrl: string };

/** The input of the method `getQueueUrl`. */
export type GetQueueUrlInput = {
  QueueName: string;
  QueueOwnerAWSAccountId?: string;
};

/** What the method `getQueueUrl` returns. */
export type GetQueueUrlOutput = { QueueUrl: string };

/** The input of the method `getQueueAttributes`. */
export type GetQueueAttributesInput = {
  QueueUrl: string;
  AttributeNames?: Array<
    | "All"
    | "ApproximateNumberOfMessages"
    | "ApproximateNumberOfMessagesDelayed"
    | "ApproximateNumberOfMessagesNotVisible"
    | "CreatedTimestamp"
    | "DelaySeconds"
    | "LastModifiedTimestamp"
    | "MaximumMessageSize"
    | "MessageRetentionPeriod"
    | "Policy"
    | "QueueArn"
    | "ReceiveMessageWaitTimeSeconds"
    | "VisibilityTimeout"
    | "RedrivePolicy"
    | "RedriveAllowPolicy"
    | "KmsMasterKeyId"
    | "KmsDataKeyReusePeriodSeconds"
    | "SqsManagedSseEnabled"
    | "FifoQueue"
    | "ContentBasedDeduplication"
    | "DeduplicationScope"
    | "FifoThroughputLimit"
  >;
};

/** What the method `getQueueAttributes` returns. */
export type GetQueueAttributesOutput = {
  Attributes: {
    FifoQueue?: queue.QueueFifoQueue;
    DelaySeconds: string;
    MaximumMessageSize: string;
    MessageRetentionPeriod: string;
    Policy?: string;
    ReceiveMessageWaitTimeSeconds: string;
    VisibilityTimeout: string;
    RedrivePolicy?: string;
    RedriveAllowPolicy?: string;
    KmsMasterKeyId?: string;
    KmsDataKeyReusePeriodSeconds?: string;
    SqsManagedSseEnabled: queue.QueueSqsManagedSseEnabled;
    ContentBasedDeduplication?: queue.QueueContentBasedDeduplication;
    DeduplicationScope?: queue.QueueDeduplicationScope;
    FifoThroughputLimit?: queue.QueueFifoThroughputLimit;
    QueueArn: string;
    CreatedTimestamp: string;
    LastModifiedTimestamp: string;
    ApproximateNumberOfMessages: string;
    ApproximateNumberOfMessagesDelayed: string;
    ApproximateNumberOfMessagesNotVisible: string;
  };
};

/** The input of the method `setQueueAttributes`. */
export type SetQueueAttributesInput = {
  QueueUrl: string;
  Attributes: {
    DelaySeconds?: string;
    MaximumMessageSize?: string;
    MessageRetentionPeriod?: string;
    Policy?: string;
    ReceiveMessageWaitTimeSeconds?: string;
    VisibilityTimeout?: string;
    RedrivePolicy?: string;
    RedriveAllowPolicy?: string;
    KmsMasterKeyId?: string;
    KmsDataKeyReusePeriodSeconds?: string;
    SqsManagedSseEnabled?: queue.QueueSqsManagedSseEnabled;
    ContentBasedDeduplication?: queue.QueueContentBasedDeduplication;
    DeduplicationScope?: queue.QueueDeduplicationScope;
    FifoThroughputLimit?: queue.QueueFifoThroughputLimit;
  };
};

/** What the method `setQueueAttributes` returns. */
export type SetQueueAttributesOutput = {};

/** The input of the method `deleteQueue`. */
export type DeleteQueueInput = { QueueUrl: string };

/** What the method `deleteQueue` returns. */
export type DeleteQueueOutput = {};

/** The input of the method `listQueues`. */
export type ListQueuesInput = {
  QueueNamePrefix?: string;
  MaxResults?: number;
  NextToken?: string;
};

/** What the method `listQueues` returns. */
export type ListQueuesOutput = {
  QueueUrls?: Array<string>;
  NextToken?: string;
};

/** The input of the method `tagQueue`. */
export type TagQueueInput = { QueueUrl: string; Tags: Record<string, string> };

/** What the method `tagQueue` returns. */
export type TagQueueOutput = {};

/** The input of the method `untagQueue`. */
export type UntagQueueInput = { QueueUrl: string; TagKeys: Array<string> };

/** What the method `untagQueue` returns. */
export type UntagQueueOutput = {};

/** The input of the method `listQueueTags`. */
export type ListQueueTagsInput = { QueueUrl: string };

/** What the method `listQueueTags` returns. */
export type ListQueueTagsOutput = { Tags?: Record<string, string> };

const method = serviceMethod("sqs");

/**
 * A client of AWS SQS, such as `new SQS({ region })`. It sends each
 * call with the AWS SDK v3's `SQSClient`. A method returns the SDK's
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
export class SQS extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new SQSClient(sdkOptions(options)), options);
  }

  /** `CreateQueue` */
  readonly createQueue = method<
    CreateQueueInput,
    CreateQueueOutput,
    Errors<"createQueue">
  >(
    this,
    "CreateQueue",
    errors.createQueue,
    (input) => new CreateQueueCommand(input),
  );

  /** `GetQueueUrl` */
  readonly getQueueUrl = method<
    GetQueueUrlInput,
    GetQueueUrlOutput,
    Errors<"getQueueUrl">
  >(
    this,
    "GetQueueUrl",
    errors.getQueueUrl,
    (input) => new GetQueueUrlCommand(input),
  );

  /** `GetQueueAttributes` */
  readonly getQueueAttributes = method<
    GetQueueAttributesInput,
    GetQueueAttributesOutput,
    Errors<"getQueueAttributes">
  >(
    this,
    "GetQueueAttributes",
    errors.getQueueAttributes,
    (input) => new GetQueueAttributesCommand(input),
  );

  /** `SetQueueAttributes` */
  readonly setQueueAttributes = method<
    SetQueueAttributesInput,
    SetQueueAttributesOutput,
    Errors<"setQueueAttributes">
  >(
    this,
    "SetQueueAttributes",
    errors.setQueueAttributes,
    (input) => new SetQueueAttributesCommand(input),
  );

  /** `DeleteQueue` */
  readonly deleteQueue = method<
    DeleteQueueInput,
    DeleteQueueOutput,
    Errors<"deleteQueue">
  >(
    this,
    "DeleteQueue",
    errors.deleteQueue,
    (input) => new DeleteQueueCommand(input),
  );

  /** `ListQueues` */
  readonly listQueues = method<
    ListQueuesInput,
    ListQueuesOutput,
    Errors<"listQueues">
  >(
    this,
    "ListQueues",
    errors.listQueues,
    (input) => new ListQueuesCommand(input),
  );

  /** `TagQueue` */
  readonly tagQueue = method<TagQueueInput, TagQueueOutput, Errors<"tagQueue">>(
    this,
    "TagQueue",
    errors.tagQueue,
    (input) => new TagQueueCommand(input),
  );

  /** `UntagQueue` */
  readonly untagQueue = method<
    UntagQueueInput,
    UntagQueueOutput,
    Errors<"untagQueue">
  >(
    this,
    "UntagQueue",
    errors.untagQueue,
    (input) => new UntagQueueCommand(input),
  );

  /** `ListQueueTags` */
  readonly listQueueTags = method<
    ListQueueTagsInput,
    ListQueueTagsOutput,
    Errors<"listQueueTags">
  >(
    this,
    "ListQueueTags",
    errors.listQueueTags,
    (input) => new ListQueueTagsCommand(input),
  );
}
