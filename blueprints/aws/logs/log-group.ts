// Generated from log-group.json by `pok generate`. Do not edit.

import type { BlueprintError } from "../../errors.ts";

/** The values of `logGroupClass`. */
export type LogGroupClass =
  "STANDARD" | "INFREQUENT_ACCESS" | "ESSENTIALS" | "DELIVERY";

/** The values of `retentionInDays`. */
export type LogGroupRetentionInDays =
  | 1
  | 3
  | 5
  | 7
  | 14
  | 30
  | 60
  | 90
  | 120
  | 150
  | 180
  | 365
  | 400
  | 545
  | 731
  | 1096
  | 1827
  | 2192
  | 2557
  | 2922
  | 3288
  | 3653;

/** The values of `dataProtectionStatus`. */
export type LogGroupDataProtectionStatus =
  "ACTIVATED" | "DELETED" | "ARCHIVED" | "DISABLED";

/** The values of `indexPolicy.source`. */
export type LogGroupIndexPolicySource = "LOG_GROUP" | "ACCOUNT";

/** The values of `transformer.transformerConfig[].listToMap.flattenedElement`. */
export type LogGroupTransformerTransformerConfigListToMapFlattenedElement =
  "first" | "last";

/** The values of `transformer.transformerConfig[].parseToOCSF.eventSource`. */
export type LogGroupTransformerTransformerConfigParseToOCSFEventSource =
  "CloudTrail" | "Route53Resolver" | "VPCFlow" | "EKSAudit" | "AWSWAF";

/** The values of `transformer.transformerConfig[].parseToOCSF.ocsfVersion`. */
export type LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion =
  "V1.1" | "V1.5";

/** The values of `transformer.transformerConfig[].typeConverter.entries[].type`. */
export type LogGroupTransformerTransformerConfigTypeConverterEntriesType =
  "boolean" | "integer" | "double" | "string";

/** The values of `inheritedProperties`. */
export type LogGroupInheritedProperties = "ACCOUNT_DATA_PROTECTION";

/** The CloudWatch Logs log group, with the fields of all of its calls. */
export type LogGroup = {
  logGroupName: string;
  logGroupClass?: LogGroupClass;
  kmsKeyId?: string;
  tags?: Record<string, string>;
  retentionInDays?: LogGroupRetentionInDays;
  retentionPolicyName?: string;
  deletionProtectionEnabled?: boolean;
  bearerTokenAuthenticationEnabled?: boolean;
  dataProtectionPolicy?: { policyDocument?: string; lastUpdatedTime?: number };
  dataProtectionStatus?: LogGroupDataProtectionStatus;
  indexPolicy?: {
    policyDocument?: string;
    lastUpdateTime?: number;
    source?: LogGroupIndexPolicySource;
  };
  transformer?: {
    transformerConfig?: Array<{
      addKeys?: {
        entries?: Array<{
          key?: string;
          value?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      copyValue?: {
        entries?: Array<{
          source?: string;
          target?: string;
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
        source?: string;
        target?: string;
        targetFormat?: string;
        matchPatterns?: Array<string>;
        sourceTimezone?: string;
        targetTimezone?: string;
        locale?: string;
      };
      deleteKeys?: { withKeys?: Array<string> };
      grok?: { source?: string; match?: string };
      listToMap?: {
        source?: string;
        key?: string;
        valueKey?: string;
        target?: string;
        flatten?: boolean;
        flattenedElement?: LogGroupTransformerTransformerConfigListToMapFlattenedElement;
      };
      lowerCaseString?: { withKeys?: Array<string> };
      moveKeys?: {
        entries?: Array<{
          source?: string;
          target?: string;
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
        eventSource?: LogGroupTransformerTransformerConfigParseToOCSFEventSource;
        ocsfVersion?: LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
        mappingVersion?: string;
      };
      parsePostgres?: { source?: string };
      parseVPC?: { source?: string };
      parseWAF?: { source?: string };
      renameKeys?: {
        entries?: Array<{
          key?: string;
          renameTo?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      splitString?: {
        entries?: Array<{ source?: string; delimiter?: string }>;
      };
      substituteString?: {
        entries?: Array<{ source?: string; from?: string; to?: string }>;
      };
      trimString?: { withKeys?: Array<string> };
      typeConverter?: {
        entries?: Array<{
          key?: string;
          type?: LogGroupTransformerTransformerConfigTypeConverterEntriesType;
        }>;
      };
      upperCaseString?: { withKeys?: Array<string> };
    }>;
    creationTime?: number;
    lastModifiedTime?: number;
  };
  resourcePolicy?: {
    policyDocument?: string;
    revisionId?: string;
    lastUpdatedTime?: number;
  };
  arn?: string;
  logGroupArn?: string;
  creationTime?: number;
  storedBytes?: number;
  metricFilterCount?: number;
  inheritedProperties?: Array<LogGroupInheritedProperties>;
};

/** The errors that the blueprint lists for each call. Look one up with `match`. */
export const errors = {
  CreateLogGroup: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DescribeLogGroups: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  ListLogGroups: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteLogGroup: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutRetentionPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteRetentionPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  AssociateKmsKey: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DisassociateKmsKey: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  TagResource: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  UntagResource: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  ListTagsForResource: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutLogGroupDeletionProtection: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutBearerTokenAuthentication: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutDataProtectionPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  GetDataProtectionPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteDataProtectionPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutIndexPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DescribeIndexPolicies: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteIndexPolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutTransformer: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  GetTransformer: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteTransformer: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  PutResourcePolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DescribeResourcePolicies: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
  DeleteResourcePolicy: [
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
      kind: "retry",
      code: "OperationAbortedException",
      status: 400,
      message:
        "A conflicting operation is currently in progress against this resource. Please try again.",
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
