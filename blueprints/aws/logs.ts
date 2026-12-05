// Generated from the blueprints of aws/logs by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import {
  type AwsCallMetadata,
  clientMethod,
  tagged,
} from "@notation/blueprints-core/internal";
import type {
  LogGroupClass,
  LogGroupRetentionInDays,
  LogGroupDataProtectionStatus,
  LogGroupIndexPolicySource,
  LogGroupTransformerTransformerConfigListToMapFlattenedElement,
  LogGroupTransformerTransformerConfigParseToOCSFEventSource,
  LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion,
  LogGroupTransformerTransformerConfigTypeConverterEntriesType,
  LogGroupInheritedProperties,
} from "./logs/log-group.ts";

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

type CreateLogGroupInput = {
  logGroupName: string;
  logGroupClass?: LogGroupClass;
  kmsKeyId?: string;
  tags?: Record<string, string>;
  deletionProtectionEnabled?: boolean;
};

type CreateLogGroupOutput = {};

type DescribeLogGroupsInput = {
  logGroupNamePrefix?: string;
  logGroupIdentifiers?: Array<string>;
  logGroupNamePattern?: string;
  logGroupClass?: string;
  includeLinkedAccounts?: boolean;
  accountIdentifiers?: Array<string>;
  limit?: number;
  nextToken?: string;
};

type DescribeLogGroupsOutput = {
  logGroups: Array<{
    logGroupName: string;
    creationTime: number;
    retentionInDays?: LogGroupRetentionInDays;
    retentionPolicyName?: string;
    metricFilterCount: number;
    arn: string;
    logGroupArn: string;
    storedBytes: number;
    kmsKeyId?: string;
    dataProtectionStatus?: LogGroupDataProtectionStatus;
    inheritedProperties?: Array<LogGroupInheritedProperties>;
    logGroupClass: LogGroupClass;
    deletionProtectionEnabled: boolean;
    bearerTokenAuthenticationEnabled: boolean;
  }>;
  nextToken: string;
};

type ListLogGroupsInput = {
  logGroupNamePattern?: string;
  logGroupClass?: string;
  includeLinkedAccounts?: boolean;
  accountIdentifiers?: Array<string>;
  dataSources?: Array<Record<string, unknown>>;
  fieldIndexNames?: Array<string>;
  logGroupTags?: Array<Record<string, unknown>>;
  limit?: number;
  nextToken?: string;
};

type ListLogGroupsOutput = {
  logGroups: Array<{
    logGroupName: string;
    logGroupArn: string;
    logGroupClass: LogGroupClass;
  }>;
  nextToken: string;
};

type DeleteLogGroupInput = { logGroupName?: string };

type DeleteLogGroupOutput = {};

type PutRetentionPolicyInput = {
  logGroupName?: string;
  retentionInDays?: LogGroupRetentionInDays;
};

type PutRetentionPolicyOutput = {};

type DeleteRetentionPolicyInput = { logGroupName?: string };

type DeleteRetentionPolicyOutput = {};

type AssociateKmsKeyInput = {
  logGroupName?: string;
  kmsKeyId?: string;
  resourceIdentifier?: string;
};

type AssociateKmsKeyOutput = {};

type DisassociateKmsKeyInput = {
  logGroupName?: string;
  resourceIdentifier?: string;
};

type DisassociateKmsKeyOutput = {};

type TagResourceInput = { resourceArn?: string; tags?: Record<string, string> };

type TagResourceOutput = {};

type UntagResourceInput = { resourceArn?: string; tagKeys?: Array<string> };

type UntagResourceOutput = {};

type ListTagsForResourceInput = { resourceArn?: string };

type ListTagsForResourceOutput = { tags: Record<string, string> };

type PutLogGroupDeletionProtectionInput = {
  logGroupIdentifier?: string;
  deletionProtectionEnabled?: boolean;
};

type PutLogGroupDeletionProtectionOutput = {};

type PutBearerTokenAuthenticationInput = {
  logGroupIdentifier?: string;
  bearerTokenAuthenticationEnabled?: boolean;
};

type PutBearerTokenAuthenticationOutput = {};

type PutDataProtectionPolicyInput = {
  logGroupIdentifier?: string;
  policyDocument?: string;
};

type PutDataProtectionPolicyOutput = {
  logGroupIdentifier: string;
  policyDocument?: string;
  lastUpdatedTime: number;
};

type GetDataProtectionPolicyInput = { logGroupIdentifier?: string };

type GetDataProtectionPolicyOutput = {
  logGroupIdentifier: string;
  policyDocument?: string;
  lastUpdatedTime: number;
};

type DeleteDataProtectionPolicyInput = { logGroupIdentifier?: string };

type DeleteDataProtectionPolicyOutput = {};

type PutIndexPolicyInput = {
  logGroupIdentifier?: string;
  policyDocument?: string;
};

type PutIndexPolicyOutput = {
  indexPolicy: {
    logGroupIdentifier: string;
    policyDocument?: string;
    lastUpdateTime: number;
    source: LogGroupIndexPolicySource;
    policyName: string;
  };
};

type DescribeIndexPoliciesInput = {
  logGroupIdentifiers?: Array<string>;
  nextToken?: string;
};

type DescribeIndexPoliciesOutput = {
  indexPolicies: Array<{
    logGroupIdentifier: string;
    policyDocument?: string;
    lastUpdateTime: number;
    source: LogGroupIndexPolicySource;
    policyName: string;
  }>;
  nextToken: string;
};

type DeleteIndexPolicyInput = { logGroupIdentifier?: string };

type DeleteIndexPolicyOutput = {};

type PutTransformerInput = {
  logGroupIdentifier?: string;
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
      flattenedElement?: LogGroupTransformerTransformerConfigListToMapFlattenedElement;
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
      eventSource: LogGroupTransformerTransformerConfigParseToOCSFEventSource;
      ocsfVersion: LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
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
        type: LogGroupTransformerTransformerConfigTypeConverterEntriesType;
      }>;
    };
    upperCaseString?: { withKeys: Array<string> };
  }>;
};

type PutTransformerOutput = {};

type GetTransformerInput = { logGroupIdentifier?: string };

type GetTransformerOutput = {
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
      flattenedElement?: LogGroupTransformerTransformerConfigListToMapFlattenedElement;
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
      eventSource: LogGroupTransformerTransformerConfigParseToOCSFEventSource;
      ocsfVersion: LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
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
        type: LogGroupTransformerTransformerConfigTypeConverterEntriesType;
      }>;
    };
    upperCaseString?: { withKeys: Array<string> };
  }>;
  creationTime?: number;
  lastModifiedTime?: number;
};

type DeleteTransformerInput = { logGroupIdentifier?: string };

type DeleteTransformerOutput = {};

type PutResourcePolicyInput = {
  resourceArn?: string;
  policyName?: string;
  policyDocument?: string;
  expectedRevisionId?: string;
};

type PutResourcePolicyOutput = {
  resourcePolicy: {
    policyDocument?: string;
    lastUpdatedTime: number;
    policyScope: string;
    resourceArn: string;
  };
  revisionId: string;
};

type DescribeResourcePoliciesInput = {
  resourceArn?: string;
  policyScope?: string;
  limit?: number;
  nextToken?: string;
};

type DescribeResourcePoliciesOutput = {
  resourcePolicies: Array<{
    policyDocument?: string;
    lastUpdatedTime: number;
    policyScope: string;
    resourceArn: string;
    revisionId: string;
  }>;
  nextToken: string;
};

type DeleteResourcePolicyInput = {
  resourceArn?: string;
  policyName?: string;
  expectedRevisionId?: string;
};

type DeleteResourcePolicyOutput = {};

/** The options of one call, as the AWS SDK takes them. */
type CallOptions = { abortSignal?: AbortSignal; requestTimeout?: number };

// The input is `never`, so that the SDK's input types aren't compared with
// the blueprints'. A blueprint doesn't say which members a call requires
// unless the call creates or changes the field, and the SDK requires more,
// such as the identifier in a call that deletes the resource.
/** The methods of an AWS SDK v3 `CloudWatchLogs` client that {@link CloudWatchLogs} calls. */
type SdkClient = {
  createLogGroup(input: never, options?: CallOptions): Promise<unknown>;
  describeLogGroups(input: never, options?: CallOptions): Promise<unknown>;
  listLogGroups(input: never, options?: CallOptions): Promise<unknown>;
  deleteLogGroup(input: never, options?: CallOptions): Promise<unknown>;
  putRetentionPolicy(input: never, options?: CallOptions): Promise<unknown>;
  deleteRetentionPolicy(input: never, options?: CallOptions): Promise<unknown>;
  associateKmsKey(input: never, options?: CallOptions): Promise<unknown>;
  disassociateKmsKey(input: never, options?: CallOptions): Promise<unknown>;
  tagResource(input: never, options?: CallOptions): Promise<unknown>;
  untagResource(input: never, options?: CallOptions): Promise<unknown>;
  listTagsForResource(input: never, options?: CallOptions): Promise<unknown>;
  putLogGroupDeletionProtection(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  putBearerTokenAuthentication(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  putDataProtectionPolicy(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  getDataProtectionPolicy(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  deleteDataProtectionPolicy(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  putIndexPolicy(input: never, options?: CallOptions): Promise<unknown>;
  describeIndexPolicies(input: never, options?: CallOptions): Promise<unknown>;
  deleteIndexPolicy(input: never, options?: CallOptions): Promise<unknown>;
  putTransformer(input: never, options?: CallOptions): Promise<unknown>;
  getTransformer(input: never, options?: CallOptions): Promise<unknown>;
  deleteTransformer(input: never, options?: CallOptions): Promise<unknown>;
  putResourcePolicy(input: never, options?: CallOptions): Promise<unknown>;
  describeResourcePolicies(
    input: never,
    options?: CallOptions,
  ): Promise<unknown>;
  deleteResourcePolicy(input: never, options?: CallOptions): Promise<unknown>;
};

// The details of a failed call. An AWS SDK error has `$metadata`. Any other
// error, such as a missing credential, has no code or status.
function metadata(name: string, error: unknown): AwsCallMetadata {
  const e = error as {
    name?: unknown;
    $metadata?: { httpStatusCode?: unknown };
  } | null;
  const answered = typeof e === "object" && e !== null && "$metadata" in e;
  const status = e?.$metadata?.httpStatusCode;
  return {
    provider: "AWS",
    service: "logs",
    call: name,
    command: `${name}Command`,
    ...(answered && typeof e.name === "string" && { code: e.name }),
    ...(answered && typeof status === "number" && { status }),
  };
}

/**
 * A client of AWS CloudWatch Logs. It sends each call with an AWS SDK v3 `CloudWatchLogs`
 * client, such as `new CloudWatchLogs({ client: new AwsSdkCloudWatchLogs({ region }) })`,
 * and throws what the SDK throws. A thrown error is tagged with the call's
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads.
 */
export class CloudWatchLogs {
  readonly #client: SdkClient;

  constructor(options: { client: SdkClient }) {
    this.#client = options.client;
  }

  #method<Input, Output, E extends BlueprintError>(
    name: string,
    errors: readonly BlueprintError[],
    send: (input: Input, options?: CallOptions) => Promise<unknown>,
  ) {
    const id = `aws/logs ${name}`;
    return clientMethod<Input, Output, E, CallOptions>(id, (input, options) =>
      tagged(
        id,
        errors,
        (error) => metadata(name, error),
        () => send(input, options) as Promise<Output>,
      ),
    );
  }

  /** `CreateLogGroup` */
  readonly createLogGroup = this.#method<
    CreateLogGroupInput,
    CreateLogGroupOutput,
    Errors<"createLogGroup">
  >("CreateLogGroup", errors.createLogGroup, (input, options) =>
    this.#client.createLogGroup(input as never, options),
  );

  /** `DescribeLogGroups` */
  readonly describeLogGroups = this.#method<
    DescribeLogGroupsInput,
    DescribeLogGroupsOutput,
    Errors<"describeLogGroups">
  >("DescribeLogGroups", errors.describeLogGroups, (input, options) =>
    this.#client.describeLogGroups(input as never, options),
  );

  /** `ListLogGroups` */
  readonly listLogGroups = this.#method<
    ListLogGroupsInput,
    ListLogGroupsOutput,
    Errors<"listLogGroups">
  >("ListLogGroups", errors.listLogGroups, (input, options) =>
    this.#client.listLogGroups(input as never, options),
  );

  /** `DeleteLogGroup` */
  readonly deleteLogGroup = this.#method<
    DeleteLogGroupInput,
    DeleteLogGroupOutput,
    Errors<"deleteLogGroup">
  >("DeleteLogGroup", errors.deleteLogGroup, (input, options) =>
    this.#client.deleteLogGroup(input as never, options),
  );

  /** `PutRetentionPolicy` */
  readonly putRetentionPolicy = this.#method<
    PutRetentionPolicyInput,
    PutRetentionPolicyOutput,
    Errors<"putRetentionPolicy">
  >("PutRetentionPolicy", errors.putRetentionPolicy, (input, options) =>
    this.#client.putRetentionPolicy(input as never, options),
  );

  /** `DeleteRetentionPolicy` */
  readonly deleteRetentionPolicy = this.#method<
    DeleteRetentionPolicyInput,
    DeleteRetentionPolicyOutput,
    Errors<"deleteRetentionPolicy">
  >("DeleteRetentionPolicy", errors.deleteRetentionPolicy, (input, options) =>
    this.#client.deleteRetentionPolicy(input as never, options),
  );

  /** `AssociateKmsKey` */
  readonly associateKmsKey = this.#method<
    AssociateKmsKeyInput,
    AssociateKmsKeyOutput,
    Errors<"associateKmsKey">
  >("AssociateKmsKey", errors.associateKmsKey, (input, options) =>
    this.#client.associateKmsKey(input as never, options),
  );

  /** `DisassociateKmsKey` */
  readonly disassociateKmsKey = this.#method<
    DisassociateKmsKeyInput,
    DisassociateKmsKeyOutput,
    Errors<"disassociateKmsKey">
  >("DisassociateKmsKey", errors.disassociateKmsKey, (input, options) =>
    this.#client.disassociateKmsKey(input as never, options),
  );

  /** `TagResource` */
  readonly tagResource = this.#method<
    TagResourceInput,
    TagResourceOutput,
    Errors<"tagResource">
  >("TagResource", errors.tagResource, (input, options) =>
    this.#client.tagResource(input as never, options),
  );

  /** `UntagResource` */
  readonly untagResource = this.#method<
    UntagResourceInput,
    UntagResourceOutput,
    Errors<"untagResource">
  >("UntagResource", errors.untagResource, (input, options) =>
    this.#client.untagResource(input as never, options),
  );

  /** `ListTagsForResource` */
  readonly listTagsForResource = this.#method<
    ListTagsForResourceInput,
    ListTagsForResourceOutput,
    Errors<"listTagsForResource">
  >("ListTagsForResource", errors.listTagsForResource, (input, options) =>
    this.#client.listTagsForResource(input as never, options),
  );

  /** `PutLogGroupDeletionProtection` */
  readonly putLogGroupDeletionProtection = this.#method<
    PutLogGroupDeletionProtectionInput,
    PutLogGroupDeletionProtectionOutput,
    Errors<"putLogGroupDeletionProtection">
  >(
    "PutLogGroupDeletionProtection",
    errors.putLogGroupDeletionProtection,
    (input, options) =>
      this.#client.putLogGroupDeletionProtection(input as never, options),
  );

  /** `PutBearerTokenAuthentication` */
  readonly putBearerTokenAuthentication = this.#method<
    PutBearerTokenAuthenticationInput,
    PutBearerTokenAuthenticationOutput,
    Errors<"putBearerTokenAuthentication">
  >(
    "PutBearerTokenAuthentication",
    errors.putBearerTokenAuthentication,
    (input, options) =>
      this.#client.putBearerTokenAuthentication(input as never, options),
  );

  /** `PutDataProtectionPolicy` */
  readonly putDataProtectionPolicy = this.#method<
    PutDataProtectionPolicyInput,
    PutDataProtectionPolicyOutput,
    Errors<"putDataProtectionPolicy">
  >(
    "PutDataProtectionPolicy",
    errors.putDataProtectionPolicy,
    (input, options) =>
      this.#client.putDataProtectionPolicy(input as never, options),
  );

  /** `GetDataProtectionPolicy` */
  readonly getDataProtectionPolicy = this.#method<
    GetDataProtectionPolicyInput,
    GetDataProtectionPolicyOutput,
    Errors<"getDataProtectionPolicy">
  >(
    "GetDataProtectionPolicy",
    errors.getDataProtectionPolicy,
    (input, options) =>
      this.#client.getDataProtectionPolicy(input as never, options),
  );

  /** `DeleteDataProtectionPolicy` */
  readonly deleteDataProtectionPolicy = this.#method<
    DeleteDataProtectionPolicyInput,
    DeleteDataProtectionPolicyOutput,
    Errors<"deleteDataProtectionPolicy">
  >(
    "DeleteDataProtectionPolicy",
    errors.deleteDataProtectionPolicy,
    (input, options) =>
      this.#client.deleteDataProtectionPolicy(input as never, options),
  );

  /** `PutIndexPolicy` */
  readonly putIndexPolicy = this.#method<
    PutIndexPolicyInput,
    PutIndexPolicyOutput,
    Errors<"putIndexPolicy">
  >("PutIndexPolicy", errors.putIndexPolicy, (input, options) =>
    this.#client.putIndexPolicy(input as never, options),
  );

  /** `DescribeIndexPolicies` */
  readonly describeIndexPolicies = this.#method<
    DescribeIndexPoliciesInput,
    DescribeIndexPoliciesOutput,
    Errors<"describeIndexPolicies">
  >("DescribeIndexPolicies", errors.describeIndexPolicies, (input, options) =>
    this.#client.describeIndexPolicies(input as never, options),
  );

  /** `DeleteIndexPolicy` */
  readonly deleteIndexPolicy = this.#method<
    DeleteIndexPolicyInput,
    DeleteIndexPolicyOutput,
    Errors<"deleteIndexPolicy">
  >("DeleteIndexPolicy", errors.deleteIndexPolicy, (input, options) =>
    this.#client.deleteIndexPolicy(input as never, options),
  );

  /** `PutTransformer` */
  readonly putTransformer = this.#method<
    PutTransformerInput,
    PutTransformerOutput,
    Errors<"putTransformer">
  >("PutTransformer", errors.putTransformer, (input, options) =>
    this.#client.putTransformer(input as never, options),
  );

  /** `GetTransformer` */
  readonly getTransformer = this.#method<
    GetTransformerInput,
    GetTransformerOutput,
    Errors<"getTransformer">
  >("GetTransformer", errors.getTransformer, (input, options) =>
    this.#client.getTransformer(input as never, options),
  );

  /** `DeleteTransformer` */
  readonly deleteTransformer = this.#method<
    DeleteTransformerInput,
    DeleteTransformerOutput,
    Errors<"deleteTransformer">
  >("DeleteTransformer", errors.deleteTransformer, (input, options) =>
    this.#client.deleteTransformer(input as never, options),
  );

  /** `PutResourcePolicy` */
  readonly putResourcePolicy = this.#method<
    PutResourcePolicyInput,
    PutResourcePolicyOutput,
    Errors<"putResourcePolicy">
  >("PutResourcePolicy", errors.putResourcePolicy, (input, options) =>
    this.#client.putResourcePolicy(input as never, options),
  );

  /** `DescribeResourcePolicies` */
  readonly describeResourcePolicies = this.#method<
    DescribeResourcePoliciesInput,
    DescribeResourcePoliciesOutput,
    Errors<"describeResourcePolicies">
  >(
    "DescribeResourcePolicies",
    errors.describeResourcePolicies,
    (input, options) =>
      this.#client.describeResourcePolicies(input as never, options),
  );

  /** `DeleteResourcePolicy` */
  readonly deleteResourcePolicy = this.#method<
    DeleteResourcePolicyInput,
    DeleteResourcePolicyOutput,
    Errors<"deleteResourcePolicy">
  >("DeleteResourcePolicy", errors.deleteResourcePolicy, (input, options) =>
    this.#client.deleteResourcePolicy(input as never, options),
  );
}
