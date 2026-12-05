// Generated from the blueprints of aws/logs by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import { AwsClient, type CallOptions, serviceMethod } from "./client.ts";
import type * as logGroup from "./logs/log-group.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createLogGroup: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'logGroupName' failed to satisfy constraint: Member must not be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Invalid LogGroup or LogStream, both must have length less than or equal to 512.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'logGroupName' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_/#A-Za-z0-9]+",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Log groups starting with AWS/ are reserved for AWS.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "2 validation errors detected: Value at 'logGroupName' failed to satisfy constraint: Member must have length greater than or equal to 1; Value at 'logGroupName' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_/#A-Za-z0-9]+",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'logGroupClass' failed to satisfy constraint: Member must satisfy enum value set: [ESSENTIALS, INFREQUENT_ACCESS, DELIVERY, STANDARD]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "The specified KMS Key Id could not be found.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Invalid key usage specified, only encrypt/decrypt are supported.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "The specified KMS Key Id is not in active state",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]+)$]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Tags starting with 'AWS:' are reserved for AWS use.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResourceAlreadyExistsException",
      status: 400,
      message: "The specified log group already exists",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message:
        "The specified KMS key does not exist or is not allowed to be used with Arn '{log_group_arn}'",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  describeLogGroups: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  listLogGroups: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteLogGroup: [
    {
      kind: "refused",
      code: "InvalidParameterException",
      status: 400,
      message:
        "LogGroup has delete protection enabled. Disable delete protection before attempting to delete the resource.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putRetentionPolicy: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Invalid retention value. Valid values are: [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653]",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    {
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteRetentionPolicy: [
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  associateKmsKey: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "The specified KMS Key Id could not be found.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 400,
      message:
        "The specified KMS key does not exist or is not allowed to be used with Arn '{log_group_arn}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  disassociateKmsKey: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]+)$]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 0, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)$]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Tags starting with 'AWS:' are reserved for AWS use.",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "InvalidParameterException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  untagResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  listTagsForResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putLogGroupDeletionProtection: [
    { kind: "refused", code: "InvalidOperationException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putBearerTokenAuthentication: [
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "refused", code: "InvalidOperationException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putDataProtectionPolicy: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Policy Version is required",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message:
        "Log group '{log_group_name}' for owner '{account_id}' cannot be found",
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  getDataProtectionPolicy: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message:
        "Log group '{log_group_name}' for owner '{account_id}' cannot be found",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteDataProtectionPolicy: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message:
        "Log group '{log_group_name}' for owner '{account_id}' cannot be found",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putIndexPolicy: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Policy document contains invalid JSON format.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Log group cannot be found.",
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  describeIndexPolicies: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Log group cannot be found.",
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteIndexPolicy: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "Log group cannot be found.",
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putTransformer: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'transformerConfig' failed to satisfy constraint: Member must have length greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "1 validation error detected: Value at 'transformerConfig' failed to satisfy constraint: Member must have length less than or equal to 20",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Transformer config should begin with parser. Allowed parsers are {parser_names}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Log processor {processor_type} must be in the first position of the processor list",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Transformer config should have a maximum of 1 built in parser",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message:
        "Transformer config should have a maximum of 1 {processor_type} processors",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Processor cannot be null",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "Processor can only be of a single type",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      message: "No definition for key '{pattern}' found",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "quota", code: "LimitExceededException" },
    { kind: "refused", code: "InvalidOperationException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  getTransformer: [
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "refused", code: "InvalidOperationException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteTransformer: [
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "This operation is only supported on the Standard log class.",
    },
    { kind: "refused", code: "InvalidOperationException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  putResourcePolicy: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "LimitExceededException" },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  describeResourcePolicies: [
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
  deleteResourcePolicy: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "No policy found for ResourceArn",
    },
    {
      kind: "refused",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 400,
      message: "The specified log group does not exist.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
    { kind: "retry", code: "ThrottlingException", message: "Rate exceeded" },
    { kind: "retry", code: "ServiceUnavailableException" },
  ],
} as const satisfies Record<string, readonly BlueprintError[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createLogGroup`. */
export type CreateLogGroupInput = {
  logGroupName: string;
  logGroupClass?: logGroup.LogGroupClass;
  kmsKeyId?: string;
  tags?: Record<string, string>;
  deletionProtectionEnabled?: boolean;
};

/** What the method `createLogGroup` returns. */
export type CreateLogGroupOutput = {};

/** The input of the method `describeLogGroups`. */
export type DescribeLogGroupsInput = {
  logGroupNamePrefix?: string;
  logGroupIdentifiers?: Array<string>;
  logGroupNamePattern?: string;
  logGroupClass?: logGroup.LogGroupClass;
  includeLinkedAccounts?: boolean;
  accountIdentifiers?: Array<string>;
  limit?: number;
  nextToken?: string;
};

/** What the method `describeLogGroups` returns. */
export type DescribeLogGroupsOutput = {
  logGroups: Array<{
    logGroupName: string;
    creationTime: number;
    retentionInDays?: logGroup.LogGroupRetentionInDays;
    retentionPolicyName?: string;
    metricFilterCount: number;
    arn: string;
    logGroupArn: string;
    storedBytes: number;
    kmsKeyId?: string;
    dataProtectionStatus?: logGroup.LogGroupDataProtectionStatus;
    inheritedProperties?: Array<logGroup.LogGroupInheritedProperties>;
    logGroupClass: logGroup.LogGroupClass;
    deletionProtectionEnabled: boolean;
    bearerTokenAuthenticationEnabled: boolean;
  }>;
  nextToken?: string;
};

/** The input of the method `listLogGroups`. */
export type ListLogGroupsInput = {
  logGroupNamePattern?: string;
  logGroupClass?: logGroup.LogGroupClass;
  includeLinkedAccounts?: boolean;
  accountIdentifiers?: Array<string>;
  dataSources?: Array<{ name: string; type?: string }>;
  fieldIndexNames?: Array<string>;
  logGroupTags?: Array<{ key: string; values?: Array<string> }>;
  limit?: number;
  nextToken?: string;
};

/** What the method `listLogGroups` returns. */
export type ListLogGroupsOutput = {
  logGroups: Array<{
    logGroupName: string;
    logGroupArn: string;
    logGroupClass: logGroup.LogGroupClass;
  }>;
  nextToken?: string;
};

/** The input of the method `deleteLogGroup`. */
export type DeleteLogGroupInput = { logGroupName: string };

/** What the method `deleteLogGroup` returns. */
export type DeleteLogGroupOutput = {};

/** The input of the method `putRetentionPolicy`. */
export type PutRetentionPolicyInput = {
  logGroupName: string;
  retentionInDays: logGroup.LogGroupRetentionInDays;
};

/** What the method `putRetentionPolicy` returns. */
export type PutRetentionPolicyOutput = {};

/** The input of the method `deleteRetentionPolicy`. */
export type DeleteRetentionPolicyInput = { logGroupName: string };

/** What the method `deleteRetentionPolicy` returns. */
export type DeleteRetentionPolicyOutput = {};

/** The input of the method `associateKmsKey`. */
export type AssociateKmsKeyInput = {
  logGroupName?: string;
  kmsKeyId: string;
  resourceIdentifier?: string;
};

/** What the method `associateKmsKey` returns. */
export type AssociateKmsKeyOutput = {};

/** The input of the method `disassociateKmsKey`. */
export type DisassociateKmsKeyInput = {
  logGroupName?: string;
  resourceIdentifier?: string;
};

/** What the method `disassociateKmsKey` returns. */
export type DisassociateKmsKeyOutput = {};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  resourceArn: string;
  tags: Record<string, string>;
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

/** The input of the method `listTagsForResource`. */
export type ListTagsForResourceInput = { resourceArn: string };

/** What the method `listTagsForResource` returns. */
export type ListTagsForResourceOutput = { tags: Record<string, string> };

/** The input of the method `putLogGroupDeletionProtection`. */
export type PutLogGroupDeletionProtectionInput = {
  logGroupIdentifier: string;
  deletionProtectionEnabled: boolean;
};

/** What the method `putLogGroupDeletionProtection` returns. */
export type PutLogGroupDeletionProtectionOutput = {};

/** The input of the method `putBearerTokenAuthentication`. */
export type PutBearerTokenAuthenticationInput = {
  logGroupIdentifier: string;
  bearerTokenAuthenticationEnabled: boolean;
};

/** What the method `putBearerTokenAuthentication` returns. */
export type PutBearerTokenAuthenticationOutput = {};

/** The input of the method `putDataProtectionPolicy`. */
export type PutDataProtectionPolicyInput = {
  logGroupIdentifier: string;
  policyDocument: string;
};

/** What the method `putDataProtectionPolicy` returns. */
export type PutDataProtectionPolicyOutput = {
  logGroupIdentifier: string;
  policyDocument?: string;
  lastUpdatedTime: number;
};

/** The input of the method `getDataProtectionPolicy`. */
export type GetDataProtectionPolicyInput = { logGroupIdentifier: string };

/** What the method `getDataProtectionPolicy` returns. */
export type GetDataProtectionPolicyOutput = {
  logGroupIdentifier: string;
  policyDocument?: string;
  lastUpdatedTime: number;
};

/** The input of the method `deleteDataProtectionPolicy`. */
export type DeleteDataProtectionPolicyInput = { logGroupIdentifier: string };

/** What the method `deleteDataProtectionPolicy` returns. */
export type DeleteDataProtectionPolicyOutput = {};

/** The input of the method `putIndexPolicy`. */
export type PutIndexPolicyInput = {
  logGroupIdentifier: string;
  policyDocument: string;
};

/** What the method `putIndexPolicy` returns. */
export type PutIndexPolicyOutput = {
  indexPolicy: {
    logGroupIdentifier: string;
    policyDocument?: string;
    lastUpdateTime: number;
    source: logGroup.LogGroupIndexPolicySource;
    policyName: string;
  };
};

/** The input of the method `describeIndexPolicies`. */
export type DescribeIndexPoliciesInput = {
  logGroupIdentifiers: Array<string>;
  nextToken?: string;
};

/** What the method `describeIndexPolicies` returns. */
export type DescribeIndexPoliciesOutput = {
  indexPolicies: Array<{
    logGroupIdentifier: string;
    policyDocument?: string;
    lastUpdateTime: number;
    source: logGroup.LogGroupIndexPolicySource;
    policyName: string;
  }>;
  nextToken?: string;
};

/** The input of the method `deleteIndexPolicy`. */
export type DeleteIndexPolicyInput = { logGroupIdentifier: string };

/** What the method `deleteIndexPolicy` returns. */
export type DeleteIndexPolicyOutput = {};

/** The input of the method `putTransformer`. */
export type PutTransformerInput = {
  logGroupIdentifier: string;
  transformerConfig: Array<{
    addKeys?: {
      entries: Array<{
        key: string;
        value: string;
        overwriteIfExists?: boolean;
      }>;
    };
    copyValue?: {
      entries: Array<{
        source: string;
        target: string;
        overwriteIfExists?: boolean;
      }>;
    };
    csv?: {
      quoteCharacter?: string;
      delimiter?: string;
      columns?: Array<string>;
      source?: string;
      destination?: string;
    };
    dateTimeConverter?: {
      source: string;
      target: string;
      targetFormat?: string;
      matchPatterns: Array<string>;
      sourceTimezone?: string;
      targetTimezone?: string;
      locale?: string;
    };
    deleteKeys?: { withKeys: Array<string> };
    grok?: { source?: string; match: string };
    listToMap?: {
      source: string;
      key: string;
      valueKey?: string;
      target?: string;
      flatten?: boolean;
      flattenedElement?: logGroup.LogGroupTransformerTransformerConfigListToMapFlattenedElement;
    };
    lowerCaseString?: { withKeys: Array<string> };
    moveKeys?: {
      entries: Array<{
        source: string;
        target: string;
        overwriteIfExists?: boolean;
      }>;
    };
    parseCloudfront?: { source?: string };
    parseJSON?: { source?: string; destination?: string };
    parseKeyValue?: {
      source?: string;
      destination?: string;
      fieldDelimiter?: string;
      keyValueDelimiter?: string;
      keyPrefix?: string;
      nonMatchValue?: string;
      overwriteIfExists?: boolean;
    };
    parseRoute53?: { source?: string };
    parseToOCSF?: {
      source?: string;
      eventSource: logGroup.LogGroupTransformerTransformerConfigParseToOCSFEventSource;
      ocsfVersion: logGroup.LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
      mappingVersion?: string;
    };
    parsePostgres?: { source?: string };
    parseVPC?: { source?: string };
    parseWAF?: { source?: string };
    renameKeys?: {
      entries: Array<{
        key: string;
        renameTo: string;
        overwriteIfExists?: boolean;
      }>;
    };
    splitString?: { entries: Array<{ source: string; delimiter: string }> };
    substituteString?: {
      entries: Array<{ source: string; from: string; to: string }>;
    };
    trimString?: { withKeys: Array<string> };
    typeConverter?: {
      entries: Array<{
        key: string;
        type: logGroup.LogGroupTransformerTransformerConfigTypeConverterEntriesType;
      }>;
    };
    upperCaseString?: { withKeys: Array<string> };
  }>;
};

/** What the method `putTransformer` returns. */
export type PutTransformerOutput = {};

/** The input of the method `getTransformer`. */
export type GetTransformerInput = { logGroupIdentifier: string };

/** What the method `getTransformer` returns. */
export type GetTransformerOutput = {
  logGroupIdentifier: string;
  transformerConfig: Array<{
    addKeys?: {
      entries: Array<{
        key: string;
        value: string;
        overwriteIfExists: boolean;
      }>;
    };
    copyValue?: {
      entries: Array<{
        source: string;
        target: string;
        overwriteIfExists: boolean;
      }>;
    };
    csv?: {
      quoteCharacter?: string;
      delimiter?: string;
      columns?: Array<string>;
      source?: string;
      destination?: string;
    };
    dateTimeConverter?: {
      source: string;
      target: string;
      targetFormat?: string;
      matchPatterns: Array<string>;
      sourceTimezone?: string;
      targetTimezone?: string;
      locale?: string;
    };
    deleteKeys?: { withKeys: Array<string> };
    grok?: { source?: string; match: string };
    listToMap: {
      source: string;
      key: string;
      valueKey?: string;
      target?: string;
      flatten: boolean;
      flattenedElement?: logGroup.LogGroupTransformerTransformerConfigListToMapFlattenedElement;
    };
    lowerCaseString?: { withKeys: Array<string> };
    moveKeys?: {
      entries: Array<{
        source: string;
        target: string;
        overwriteIfExists: boolean;
      }>;
    };
    parseCloudfront?: { source?: string };
    parseJSON?: { source?: string; destination?: string };
    parseKeyValue: {
      source?: string;
      destination?: string;
      fieldDelimiter?: string;
      keyValueDelimiter?: string;
      keyPrefix?: string;
      nonMatchValue?: string;
      overwriteIfExists: boolean;
    };
    parseRoute53?: { source?: string };
    parseToOCSF?: {
      source?: string;
      eventSource: logGroup.LogGroupTransformerTransformerConfigParseToOCSFEventSource;
      ocsfVersion: logGroup.LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
      mappingVersion?: string;
    };
    parsePostgres?: { source?: string };
    parseVPC?: { source?: string };
    parseWAF?: { source?: string };
    renameKeys?: {
      entries: Array<{
        key: string;
        renameTo: string;
        overwriteIfExists: boolean;
      }>;
    };
    splitString?: { entries: Array<{ source: string; delimiter: string }> };
    substituteString?: {
      entries: Array<{ source: string; from: string; to: string }>;
    };
    trimString?: { withKeys: Array<string> };
    typeConverter?: {
      entries: Array<{
        key: string;
        type: logGroup.LogGroupTransformerTransformerConfigTypeConverterEntriesType;
      }>;
    };
    upperCaseString?: { withKeys: Array<string> };
  }>;
  creationTime?: number;
  lastModifiedTime?: number;
};

/** The input of the method `deleteTransformer`. */
export type DeleteTransformerInput = { logGroupIdentifier: string };

/** What the method `deleteTransformer` returns. */
export type DeleteTransformerOutput = {};

/** The input of the method `putResourcePolicy`. */
export type PutResourcePolicyInput = {
  resourceArn?: string;
  policyName?: string;
  policyDocument?: string;
  expectedRevisionId?: string;
};

/** What the method `putResourcePolicy` returns. */
export type PutResourcePolicyOutput = {
  resourcePolicy: {
    policyDocument?: string;
    lastUpdatedTime: number;
    policyScope: string;
    resourceArn: string;
  };
  revisionId: string;
};

/** The input of the method `describeResourcePolicies`. */
export type DescribeResourcePoliciesInput = {
  resourceArn?: string;
  policyScope?: "ACCOUNT" | "RESOURCE";
  limit?: number;
  nextToken?: string;
};

/** What the method `describeResourcePolicies` returns. */
export type DescribeResourcePoliciesOutput = {
  resourcePolicies: Array<{
    policyDocument?: string;
    lastUpdatedTime: number;
    policyScope: string;
    resourceArn: string;
    revisionId: string;
  }>;
  nextToken?: string;
};

/** The input of the method `deleteResourcePolicy`. */
export type DeleteResourcePolicyInput = {
  resourceArn?: string;
  policyName?: string;
  expectedRevisionId?: string;
};

/** What the method `deleteResourcePolicy` returns. */
export type DeleteResourcePolicyOutput = {};

/**
 * The methods of an AWS SDK v3 `CloudWatchLogs` client that {@link CloudWatchLogs}
 * calls. A client fits when each of its methods accepts the input of the
 * method of {@link CloudWatchLogs} that has its name.
 */
type SdkClient = {
  createLogGroup: (
    input: CreateLogGroupInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  describeLogGroups: (
    input: DescribeLogGroupsInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  listLogGroups: (
    input: ListLogGroupsInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteLogGroup: (
    input: DeleteLogGroupInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putRetentionPolicy: (
    input: PutRetentionPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteRetentionPolicy: (
    input: DeleteRetentionPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  associateKmsKey: (
    input: AssociateKmsKeyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  disassociateKmsKey: (
    input: DisassociateKmsKeyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  tagResource: (
    input: TagResourceInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  untagResource: (
    input: UntagResourceInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  listTagsForResource: (
    input: ListTagsForResourceInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putLogGroupDeletionProtection: (
    input: PutLogGroupDeletionProtectionInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putBearerTokenAuthentication: (
    input: PutBearerTokenAuthenticationInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putDataProtectionPolicy: (
    input: PutDataProtectionPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  getDataProtectionPolicy: (
    input: GetDataProtectionPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteDataProtectionPolicy: (
    input: DeleteDataProtectionPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putIndexPolicy: (
    input: PutIndexPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  describeIndexPolicies: (
    input: DescribeIndexPoliciesInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteIndexPolicy: (
    input: DeleteIndexPolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putTransformer: (
    input: PutTransformerInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  getTransformer: (
    input: GetTransformerInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteTransformer: (
    input: DeleteTransformerInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  putResourcePolicy: (
    input: PutResourcePolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  describeResourcePolicies: (
    input: DescribeResourcePoliciesInput,
    options?: CallOptions,
  ) => Promise<unknown>;
  deleteResourcePolicy: (
    input: DeleteResourcePolicyInput,
    options?: CallOptions,
  ) => Promise<unknown>;
};

const method = serviceMethod<SdkClient>("logs");

/**
 * A client of AWS CloudWatch Logs. It sends each call with an AWS SDK v3 `CloudWatchLogs`
 * client, such as `new CloudWatchLogs({ client: new AwsSdkCloudWatchLogs({ region }) })`,
 * and throws what the SDK throws. A method returns the SDK's response as it
 * is, so it also has the SDK's `$metadata`, which its type leaves out. A
 * thrown error is tagged with the call's blueprint error, which
 * `matchError` reads, and the details of the call, which `errorMetadata`
 * reads.
 */
export class CloudWatchLogs extends AwsClient<SdkClient> {
  /** `CreateLogGroup` */
  readonly createLogGroup = method<
    CreateLogGroupInput,
    CreateLogGroupOutput,
    Errors<"createLogGroup">
  >(this, "CreateLogGroup", errors.createLogGroup, (sdk, input, options) =>
    sdk.createLogGroup(input, options),
  );

  /** `DescribeLogGroups` */
  readonly describeLogGroups = method<
    DescribeLogGroupsInput,
    DescribeLogGroupsOutput,
    Errors<"describeLogGroups">
  >(
    this,
    "DescribeLogGroups",
    errors.describeLogGroups,
    (sdk, input, options) => sdk.describeLogGroups(input, options),
  );

  /** `ListLogGroups` */
  readonly listLogGroups = method<
    ListLogGroupsInput,
    ListLogGroupsOutput,
    Errors<"listLogGroups">
  >(this, "ListLogGroups", errors.listLogGroups, (sdk, input, options) =>
    sdk.listLogGroups(input, options),
  );

  /** `DeleteLogGroup` */
  readonly deleteLogGroup = method<
    DeleteLogGroupInput,
    DeleteLogGroupOutput,
    Errors<"deleteLogGroup">
  >(this, "DeleteLogGroup", errors.deleteLogGroup, (sdk, input, options) =>
    sdk.deleteLogGroup(input, options),
  );

  /** `PutRetentionPolicy` */
  readonly putRetentionPolicy = method<
    PutRetentionPolicyInput,
    PutRetentionPolicyOutput,
    Errors<"putRetentionPolicy">
  >(
    this,
    "PutRetentionPolicy",
    errors.putRetentionPolicy,
    (sdk, input, options) => sdk.putRetentionPolicy(input, options),
  );

  /** `DeleteRetentionPolicy` */
  readonly deleteRetentionPolicy = method<
    DeleteRetentionPolicyInput,
    DeleteRetentionPolicyOutput,
    Errors<"deleteRetentionPolicy">
  >(
    this,
    "DeleteRetentionPolicy",
    errors.deleteRetentionPolicy,
    (sdk, input, options) => sdk.deleteRetentionPolicy(input, options),
  );

  /** `AssociateKmsKey` */
  readonly associateKmsKey = method<
    AssociateKmsKeyInput,
    AssociateKmsKeyOutput,
    Errors<"associateKmsKey">
  >(this, "AssociateKmsKey", errors.associateKmsKey, (sdk, input, options) =>
    sdk.associateKmsKey(input, options),
  );

  /** `DisassociateKmsKey` */
  readonly disassociateKmsKey = method<
    DisassociateKmsKeyInput,
    DisassociateKmsKeyOutput,
    Errors<"disassociateKmsKey">
  >(
    this,
    "DisassociateKmsKey",
    errors.disassociateKmsKey,
    (sdk, input, options) => sdk.disassociateKmsKey(input, options),
  );

  /** `TagResource` */
  readonly tagResource = method<
    TagResourceInput,
    TagResourceOutput,
    Errors<"tagResource">
  >(this, "TagResource", errors.tagResource, (sdk, input, options) =>
    sdk.tagResource(input, options),
  );

  /** `UntagResource` */
  readonly untagResource = method<
    UntagResourceInput,
    UntagResourceOutput,
    Errors<"untagResource">
  >(this, "UntagResource", errors.untagResource, (sdk, input, options) =>
    sdk.untagResource(input, options),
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
    (sdk, input, options) => sdk.listTagsForResource(input, options),
  );

  /** `PutLogGroupDeletionProtection` */
  readonly putLogGroupDeletionProtection = method<
    PutLogGroupDeletionProtectionInput,
    PutLogGroupDeletionProtectionOutput,
    Errors<"putLogGroupDeletionProtection">
  >(
    this,
    "PutLogGroupDeletionProtection",
    errors.putLogGroupDeletionProtection,
    (sdk, input, options) => sdk.putLogGroupDeletionProtection(input, options),
  );

  /** `PutBearerTokenAuthentication` */
  readonly putBearerTokenAuthentication = method<
    PutBearerTokenAuthenticationInput,
    PutBearerTokenAuthenticationOutput,
    Errors<"putBearerTokenAuthentication">
  >(
    this,
    "PutBearerTokenAuthentication",
    errors.putBearerTokenAuthentication,
    (sdk, input, options) => sdk.putBearerTokenAuthentication(input, options),
  );

  /** `PutDataProtectionPolicy` */
  readonly putDataProtectionPolicy = method<
    PutDataProtectionPolicyInput,
    PutDataProtectionPolicyOutput,
    Errors<"putDataProtectionPolicy">
  >(
    this,
    "PutDataProtectionPolicy",
    errors.putDataProtectionPolicy,
    (sdk, input, options) => sdk.putDataProtectionPolicy(input, options),
  );

  /** `GetDataProtectionPolicy` */
  readonly getDataProtectionPolicy = method<
    GetDataProtectionPolicyInput,
    GetDataProtectionPolicyOutput,
    Errors<"getDataProtectionPolicy">
  >(
    this,
    "GetDataProtectionPolicy",
    errors.getDataProtectionPolicy,
    (sdk, input, options) => sdk.getDataProtectionPolicy(input, options),
  );

  /** `DeleteDataProtectionPolicy` */
  readonly deleteDataProtectionPolicy = method<
    DeleteDataProtectionPolicyInput,
    DeleteDataProtectionPolicyOutput,
    Errors<"deleteDataProtectionPolicy">
  >(
    this,
    "DeleteDataProtectionPolicy",
    errors.deleteDataProtectionPolicy,
    (sdk, input, options) => sdk.deleteDataProtectionPolicy(input, options),
  );

  /** `PutIndexPolicy` */
  readonly putIndexPolicy = method<
    PutIndexPolicyInput,
    PutIndexPolicyOutput,
    Errors<"putIndexPolicy">
  >(this, "PutIndexPolicy", errors.putIndexPolicy, (sdk, input, options) =>
    sdk.putIndexPolicy(input, options),
  );

  /** `DescribeIndexPolicies` */
  readonly describeIndexPolicies = method<
    DescribeIndexPoliciesInput,
    DescribeIndexPoliciesOutput,
    Errors<"describeIndexPolicies">
  >(
    this,
    "DescribeIndexPolicies",
    errors.describeIndexPolicies,
    (sdk, input, options) => sdk.describeIndexPolicies(input, options),
  );

  /** `DeleteIndexPolicy` */
  readonly deleteIndexPolicy = method<
    DeleteIndexPolicyInput,
    DeleteIndexPolicyOutput,
    Errors<"deleteIndexPolicy">
  >(
    this,
    "DeleteIndexPolicy",
    errors.deleteIndexPolicy,
    (sdk, input, options) => sdk.deleteIndexPolicy(input, options),
  );

  /** `PutTransformer` */
  readonly putTransformer = method<
    PutTransformerInput,
    PutTransformerOutput,
    Errors<"putTransformer">
  >(this, "PutTransformer", errors.putTransformer, (sdk, input, options) =>
    sdk.putTransformer(input, options),
  );

  /** `GetTransformer` */
  readonly getTransformer = method<
    GetTransformerInput,
    GetTransformerOutput,
    Errors<"getTransformer">
  >(this, "GetTransformer", errors.getTransformer, (sdk, input, options) =>
    sdk.getTransformer(input, options),
  );

  /** `DeleteTransformer` */
  readonly deleteTransformer = method<
    DeleteTransformerInput,
    DeleteTransformerOutput,
    Errors<"deleteTransformer">
  >(
    this,
    "DeleteTransformer",
    errors.deleteTransformer,
    (sdk, input, options) => sdk.deleteTransformer(input, options),
  );

  /** `PutResourcePolicy` */
  readonly putResourcePolicy = method<
    PutResourcePolicyInput,
    PutResourcePolicyOutput,
    Errors<"putResourcePolicy">
  >(
    this,
    "PutResourcePolicy",
    errors.putResourcePolicy,
    (sdk, input, options) => sdk.putResourcePolicy(input, options),
  );

  /** `DescribeResourcePolicies` */
  readonly describeResourcePolicies = method<
    DescribeResourcePoliciesInput,
    DescribeResourcePoliciesOutput,
    Errors<"describeResourcePolicies">
  >(
    this,
    "DescribeResourcePolicies",
    errors.describeResourcePolicies,
    (sdk, input, options) => sdk.describeResourcePolicies(input, options),
  );

  /** `DeleteResourcePolicy` */
  readonly deleteResourcePolicy = method<
    DeleteResourcePolicyInput,
    DeleteResourcePolicyOutput,
    Errors<"deleteResourcePolicy">
  >(
    this,
    "DeleteResourcePolicy",
    errors.deleteResourcePolicy,
    (sdk, input, options) => sdk.deleteResourcePolicy(input, options),
  );
}
