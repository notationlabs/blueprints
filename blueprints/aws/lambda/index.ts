// Generated from the blueprints of aws/lambda by `pok generate`. Do not edit.

import {
  LambdaClient,
  CreateEventSourceMappingCommand,
  GetEventSourceMappingCommand,
  UpdateEventSourceMappingCommand,
  DeleteEventSourceMappingCommand,
  ListEventSourceMappingsCommand,
  CreateFunctionCommand,
  GetFunctionCommand,
  GetFunctionConfigurationCommand,
  UpdateFunctionConfigurationCommand,
  UpdateFunctionCodeCommand,
  DeleteFunctionCommand,
  ListFunctionsCommand,
  TagResourceCommand,
  UntagResourceCommand,
  ListTagsCommand,
  PutFunctionCodeSigningConfigCommand,
  GetFunctionCodeSigningConfigCommand,
  DeleteFunctionCodeSigningConfigCommand,
  PutFunctionRecursionConfigCommand,
  GetFunctionRecursionConfigCommand,
  PutRuntimeManagementConfigCommand,
  GetRuntimeManagementConfigCommand,
  PutFunctionConcurrencyCommand,
  GetFunctionConcurrencyCommand,
  DeleteFunctionConcurrencyCommand,
  AddPermissionCommand,
  RemovePermissionCommand,
  GetPolicyCommand,
} from "@aws-sdk/client-lambda";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as eventSourceMapping from "./event-source-mapping.ts";
import type * as function_ from "./function.ts";
import type * as permission from "./permission.ts";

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
  createEventSourceMapping: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The function execution role does not have permissions to call ReceiveMessage on SQS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Function does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "StartingPosition is not valid for SQS event sources.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Timestamp is not valid for SQS event sources.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'batchSize' failed to satisfy constraint: Member must have value less than or equal to 10000",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Maximum batch window in seconds must be greater than 0 if maximum batch size is greater than 10",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'maximumBatchingWindowInSeconds' failed to satisfy constraint: Member must have value less than or equal to 300",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported ParallelizationFactor parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Error occurred while ReceiveMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported LoggingConfig parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'scalingConfig.maximumConcurrency' failed to satisfy constraint: Member must have value greater than or equal to 2",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported DestinationConfig parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported Topics parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported MaximumRecordAgeInSeconds parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported BisectBatchOnFunctionError parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported MaximumRetryAttempts parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported TumblingWindowInSeconds parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResourceConflictException",
      status: 409,
      message:
        'An event source mapping with SQS arn (" {EventSourceArn} ") and function (" {function_name} ") already exists. Please update or delete the existing mapping with UUID {UUID}',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getEventSourceMapping: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'uUID' failed to satisfy constraint: Member must have length greater than or equal to 36",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "The resource you requested does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateEventSourceMapping: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'uUID' failed to satisfy constraint: Member must have length greater than or equal to 36",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The function execution role does not have permissions to call ReceiveMessage on SQS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Function does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'batchSize' failed to satisfy constraint: Member must have value less than or equal to 10000",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Maximum batch window in seconds must be greater than 0 if maximum batch size is greater than 10",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'maximumBatchingWindowInSeconds' failed to satisfy constraint: Member must have value less than or equal to 300",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported ParallelizationFactor parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported LoggingConfig parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'scalingConfig.maximumConcurrency' failed to satisfy constraint: Member must have value greater than or equal to 2",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported DestinationConfig parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported MaximumRecordAgeInSeconds parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported BisectBatchOnFunctionError parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported MaximumRetryAttempts parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unsupported TumblingWindowInSeconds parameter for given event source mapping type.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "The resource you requested does not exist.",
    },
    { kind: "retry", code: "ResourceConflictException", status: 409 },
    {
      kind: "retry",
      code: "ResourceInUseException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteEventSourceMapping: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'uUID' failed to satisfy constraint: Member must have length greater than or equal to 36",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "The resource you requested does not exist.",
    },
    { kind: "retry", code: "ResourceConflictException", status: 409 },
    {
      kind: "retry",
      code: "ResourceInUseException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  listEventSourceMappings: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  createFunction: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "1 validation error detected: Value '{FunctionName}' at 'functionName' failed to satisfy constraint: Member must have length less than or equal to 64",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'functionName' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The runtime parameter of {Runtime} is no longer supported for creating or updating AWS Lambda functions. We recommend you use a supported runtime while creating or updating functions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "The role defined for the function cannot be assumed by Lambda.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'role' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Could not unzip uploaded file. Please check your file, then try to upload again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Error occurred while GetObject. S3 Error Code: NoSuchBucket. S3 Error Message: The specified bucket does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'timeout' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Value '{value}' at 'timeout' failed to satisfy constraint: Member must have value less than or equal to 1800",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'memorySize' failed to satisfy constraint: Member must have value greater than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "'MemorySize' value failed to satisfy constraint: Member must have value less than or equal to {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "SubnetIds and SecurityIds must coexist or be both empty list.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The provided execution role does not have permissions to call CreateNetworkInterface on EC2",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Error occurred while DescribeSubnets. EC2 Error Code: InvalidSubnetID.NotFound. EC2 Error Message: The subnet ID '{subnet}' does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Error occurred while DescribeSecurityGroups. EC2 Error Code: InvalidGroup.NotFound. EC2 Error Message: The security group '{group}' does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        'Error occurred while DescribeSecurityGroups. EC2 Error Code: InvalidGroupId.Malformed. EC2 Error Message: Invalid id: "{group}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The provided execution role does not have permissions to call SendMessage on SQS",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Error occurred while SendMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Lambda was unable to configure your environment variables because the environment variables you have provided exceeded the 4KB limit. Measured size: {size} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Lambda was unable to configure your environment variables because the environment variables you have provided contains reserved keys that are currently not supported for modification. Reserved keys used in this request: {keys}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'environment.variables' failed to satisfy constraint: Map keys must satisfy constraint: [Member must satisfy regular expression pattern: [a-zA-Z]([a-zA-Z0-9_])+]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Lambda was unable to encrypt your environment variables because the KMS key was not found. Please check your KMS key settings. KMS Exception: NotFoundException KMS Message: Key '{KMSKeyArn}' does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "Lambda was unable to encrypt your environment variables because the KMS access was denied. Please check your KMS permissions. KMS Exception: AccessDeniedException KMS Message: {message}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Cannot reference more than 5 layers.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Two different versions of the same layer are not allowed to be referenced in the same function. {LayerVersionArn} and {LayerVersionArn} are versions of the same layer.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Layer version {LayerVersionArn} does not exist.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "Lambda must be able to resolve access point {Arn} details. Please ensure the caller has permissions to call the EFS DescribeMountTargets API. {message}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The ImageConfig parameter is not supported for functions created with deployment packages.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'architectures' failed to satisfy constraint: Member must have length less than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'ephemeralStorage.size' failed to satisfy constraint: Member must have value greater than or equal to 512",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "'EphemeralStorage.Size' value failed to satisfy constraint: Member must have value less than or equal to 10240",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "{Runtime} is not supported for SnapStart enabled functions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        'LogLevel is not supported when LogFormat is set to "Text". Remove LogLevel from your request or change the LogFormat to "JSON" and try again.',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.retentionPeriodInDays' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.retentionPeriodInDays' failed to satisfy constraint: Member must have value less than or equal to 90",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "You cannot create a function with a durable configuration without an executionTimeout",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.executionTimeout' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.executionTimeout' failed to satisfy constraint: Member must have value less than or equal to 31622400",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message:
        "Capacity provider not found: {CapacityProviderArn}. Check that the ARN is correct and the capacity provider exists in this Region.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The specified value for ExecutionEnvironmentMemoryGiBPerVCpu isn't valid. The value must be 2, 4, or 8 GiB per vCPU.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        'One or more of your tags had a problem, please ensure none of your tag names start with "aws:", none are empty, and there are no duplicate tags',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags' failed to satisfy constraint: {constraint}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Number of tags exceeds resource tag limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResourceConflictException",
      status: 409,
      message: "Function already exist: {FunctionName}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "CodeSigningConfigNotFoundException",
      status: 404,
      message:
        "The code signing configuration cannot be found. Check that the provided configuration is not deleted: {CodeSigningConfigArn}.",
    },
    {
      kind: "invalid input",
      code: "CodeVerificationFailedException",
      status: 400,
      message:
        "Lambda cannot deploy the function. The function or layer might be signed using a signature that the client is not configured to accept. Check the provided signature for {function}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidCodeSignatureException",
      status: 400,
    },
    { kind: "quota", code: "CodeStorageExceededException", status: 400 },
    {
      kind: "quota",
      code: "FunctionVersionsPerCapacityProviderLimitExceededException",
      status: 400,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getFunction: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getFunctionConfiguration: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateFunctionConfiguration: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The runtime parameter of {Runtime} is no longer supported for creating or updating AWS Lambda functions. We recommend you use a supported runtime while creating or updating functions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 256",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'timeout' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Value '{value}' at 'timeout' failed to satisfy constraint: Member must have value less than or equal to 1800",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'memorySize' failed to satisfy constraint: Member must have value greater than or equal to 128",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "'MemorySize' value failed to satisfy constraint: Member must have value less than or equal to {quota}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "SubnetIds and SecurityIds must coexist or be both empty list.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The provided execution role does not have permissions to call CreateNetworkInterface on EC2",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Lambda was unable to configure your environment variables because the environment variables you have provided exceeded the 4KB limit. Measured size: {size} bytes",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Lambda was unable to configure your environment variables because the environment variables you have provided contains reserved keys that are currently not supported for modification. Reserved keys used in this request: {keys}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'environment.variables' failed to satisfy constraint: Map keys must satisfy constraint: [Member must satisfy regular expression pattern: [a-zA-Z]([a-zA-Z0-9_])+]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Please don't provide ImageConfig when the intended function PackageType is Zip.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'ephemeralStorage.size' failed to satisfy constraint: Member must have value greater than or equal to 512",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "'EphemeralStorage.Size' value failed to satisfy constraint: Member must have value less than or equal to 10240",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "{Runtime} is not supported for SnapStart enabled functions.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        'LogLevel is not supported when LogFormat is set to "Text". Remove LogLevel from your request or change the LogFormat to "JSON" and try again.',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.retentionPeriodInDays' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.retentionPeriodInDays' failed to satisfy constraint: Member must have value less than or equal to 90",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.executionTimeout' failed to satisfy constraint: Member must have value greater than or equal to 1",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'durableConfig.executionTimeout' failed to satisfy constraint: Member must have value less than or equal to 31622400",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message:
        "Capacity provider not found: {CapacityProviderArn}. Check that the ARN is correct and the capacity provider exists in this Region.",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "refused",
      code: "PreconditionFailedException",
      status: 412,
      message:
        "The Revision Id provided does not match the latest Revision Id. Call the GetFunction/GetAlias API to retrieve the latest Revision Id",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateFunctionCode: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Could not unzip uploaded file. Please check your file, then try to upload again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Please don't provide ImageUri when updating a function with packageType Zip.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "refused",
      code: "PreconditionFailedException",
      status: 412,
      message:
        "The Revision Id provided does not match the latest Revision Id. Call the GetFunction/GetAlias API to retrieve the latest Revision Id",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "CodeVerificationFailedException",
      status: 400,
      message:
        "Lambda cannot deploy the function. The function or layer might be signed using a signature that the client is not configured to accept. Check the provided signature for {function}.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidCodeSignatureException",
      status: 400,
    },
    { kind: "quota", code: "CodeStorageExceededException", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteFunction: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  listFunctions: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        'One or more of your tags had a problem, please ensure none of your tag names start with "aws:", none are empty, and there are no duplicate tags',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'tags' failed to satisfy constraint: {constraint}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "Number of tags exceeds resource tag limit.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "An error occurred and the request cannot be processed.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  untagResource: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  listTags: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'resource' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  putFunctionCodeSigningConfig: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "CodeSigningConfigNotFoundException",
      status: 404,
      message:
        "The code signing configuration cannot be found. Check that the provided configuration is not deleted: {CodeSigningConfigArn}.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getFunctionCodeSigningConfig: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteFunctionCodeSigningConfig: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  putFunctionRecursionConfig: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'recursiveLoop' failed to satisfy constraint: Member must satisfy enum value set: [Terminate, Allow]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getFunctionRecursionConfig: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "The resource you requested does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  putRuntimeManagementConfig: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Unexpected runtime version ARN when UpdateRuntimeVersionOn=Auto. Remove the runtime version ARN and retry the request.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getRuntimeManagementConfig: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  putFunctionConcurrency: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'reservedConcurrentExecutions' failed to satisfy constraint: Member must have value greater than or equal to 0",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "Specified ReservedConcurrentExecutions for function decreases account's UnreservedConcurrentExecution below its minimum value of [{minimum}].",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}:$LATEST",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getFunctionConcurrency: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteFunctionConcurrency: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}:$LATEST",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "ResourceConflictException",
      status: 409,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  addPermission: [
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message: "We currently do not support adding policies for $LATEST.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Cannot find alias arn: {FunctionArn}:{Qualifier}",
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}:{Qualifier}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must have length less than or equal to 100",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_]+)",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'action' failed to satisfy constraint: Member must satisfy regular expression pattern: (lambda:[*]|lambda:[a-zA-Z]+|[*])",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      message:
        "The provided principal was invalid. Please check the principal and try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ResourceConflictException",
      status: 409,
      message:
        "The statement id ({StatementId}) provided already exists. Please provide a new statement id, or remove the existing statement.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Function not found: {FunctionArn}",
    },
    {
      kind: "refused",
      code: "PreconditionFailedException",
      status: 412,
      message:
        "The Revision Id provided does not match the latest Revision Id. Call the GetPolicy API to retrieve the latest Revision Id",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "PolicyLengthExceededException",
      status: 400,
      message:
        "The final policy size ({size}) is bigger than the limit (20480).",
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "PublicPolicyException", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ResourceConflictException", status: 409 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  removePermission: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Cannot find alias arn: {FunctionArn}:{Qualifier}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '{value}' at 'statementId' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-zA-Z0-9-_.]+)",
    },
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "Statement {StatementId} is not found in resource policy.",
    },
    {
      kind: "refused",
      code: "PreconditionFailedException",
      status: 412,
      message:
        "The Revision Id provided does not match the latest Revision Id. Call the GetPolicy API to retrieve the latest Revision Id",
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "PublicPolicyException", status: 400 },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ResourceConflictException", status: 409 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getPolicy: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "The resource you requested does not exist.",
    },
    {
      kind: "invalid input",
      code: "InvalidParameterValueException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ResourceConflictException", status: 409 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    { kind: "retry", code: "ServiceException", status: 500 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createEventSourceMapping`. */
export type CreateEventSourceMappingInput = {
  EventSourceArn?: string;
  FunctionName: string;
  Enabled?: boolean;
  BatchSize?: number;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  MaximumBatchingWindowInSeconds?: number;
  ParallelizationFactor?: number;
  StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  Tags?: Record<string, string>;
  TumblingWindowInSeconds?: number;
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
  FunctionResponseTypes?: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** What the method `createEventSourceMapping` returns. */
export type CreateEventSourceMappingOutput = {
  UUID: string;
  StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  BatchSize: number;
  MaximumBatchingWindowInSeconds: number;
  ParallelizationFactor?: number;
  EventSourceArn?: string;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  FilterCriteriaError?: { ErrorCode: string; Message: string };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  FunctionArn: string;
  LastModified: Date;
  LastProcessingResult?: string;
  State: eventSourceMapping.EventSourceMappingState;
  StateTransitionReason: string;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  FunctionResponseTypes: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  EventSourceMappingArn: string;
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** The input of the method `getEventSourceMapping`. */
export type GetEventSourceMappingInput = { UUID: string };

/** What the method `getEventSourceMapping` returns. */
export type GetEventSourceMappingOutput = {
  UUID: string;
  StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  BatchSize: number;
  MaximumBatchingWindowInSeconds: number;
  ParallelizationFactor?: number;
  EventSourceArn?: string;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  FilterCriteriaError?: { ErrorCode: string; Message: string };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  FunctionArn: string;
  LastModified: Date;
  LastProcessingResult?: string;
  State: eventSourceMapping.EventSourceMappingState;
  StateTransitionReason: string;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  FunctionResponseTypes: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  EventSourceMappingArn: string;
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** The input of the method `updateEventSourceMapping`. */
export type UpdateEventSourceMappingInput = {
  UUID: string;
  FunctionName?: string;
  Enabled?: boolean;
  BatchSize?: number;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  MaximumBatchingWindowInSeconds?: number;
  ParallelizationFactor?: number;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  FunctionResponseTypes?: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** What the method `updateEventSourceMapping` returns. */
export type UpdateEventSourceMappingOutput = {
  UUID: string;
  StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  BatchSize: number;
  MaximumBatchingWindowInSeconds: number;
  ParallelizationFactor?: number;
  EventSourceArn?: string;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  FilterCriteriaError?: { ErrorCode: string; Message: string };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  FunctionArn: string;
  LastModified: Date;
  LastProcessingResult?: string;
  State: eventSourceMapping.EventSourceMappingState;
  StateTransitionReason: string;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  FunctionResponseTypes: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  EventSourceMappingArn: string;
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** The input of the method `deleteEventSourceMapping`. */
export type DeleteEventSourceMappingInput = { UUID: string };

/** What the method `deleteEventSourceMapping` returns. */
export type DeleteEventSourceMappingOutput = {
  UUID: string;
  StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  BatchSize: number;
  MaximumBatchingWindowInSeconds: number;
  ParallelizationFactor?: number;
  EventSourceArn?: string;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  FilterCriteriaError?: { ErrorCode: string; Message: string };
  KMSKeyArn?: string;
  MetricsConfig?: {
    Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
  };
  LoggingConfig?: {
    SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  FunctionArn: string;
  LastModified: Date;
  LastProcessingResult?: string;
  State: eventSourceMapping.EventSourceMappingState;
  StateTransitionReason: string;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  FunctionResponseTypes: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  EventSourceMappingArn: string;
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
};

/** The input of the method `listEventSourceMappings`. */
export type ListEventSourceMappingsInput = {
  EventSourceArn?: string;
  FunctionName?: string;
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listEventSourceMappings` returns. */
export type ListEventSourceMappingsOutput = {
  EventSourceMappings: Array<{
    UUID: string;
    StartingPosition?: eventSourceMapping.EventSourceMappingStartingPosition;
    StartingPositionTimestamp?: Date;
    BatchSize: number;
    MaximumBatchingWindowInSeconds: number;
    ParallelizationFactor?: number;
    EventSourceArn?: string;
    FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
    FilterCriteriaError?: { ErrorCode: string; Message: string };
    KMSKeyArn?: string;
    MetricsConfig?: {
      Metrics?: Array<eventSourceMapping.EventSourceMappingMetricsConfigMetrics>;
    };
    LoggingConfig?: {
      SystemLogLevel?: eventSourceMapping.EventSourceMappingLoggingConfigSystemLogLevel;
    };
    ScalingConfig?: { MaximumConcurrency?: number };
    FunctionArn: string;
    LastModified: Date;
    LastProcessingResult?: string;
    State: eventSourceMapping.EventSourceMappingState;
    StateTransitionReason: string;
    DestinationConfig?: {
      OnSuccess?: { Destination?: string };
      OnFailure?: { Destination?: string };
    };
    Topics?: Array<string>;
    Queues?: Array<string>;
    SourceAccessConfigurations?: Array<{
      Type?: eventSourceMapping.EventSourceMappingSourceAccessConfigurationsType;
      URI?: string;
    }>;
    SelfManagedEventSource?: { Endpoints?: Record<string, Array<string>> };
    MaximumRecordAgeInSeconds?: number;
    BisectBatchOnFunctionError?: boolean;
    MaximumRetryAttempts?: number;
    TumblingWindowInSeconds?: number;
    FunctionResponseTypes: Array<eventSourceMapping.EventSourceMappingFunctionResponseTypes>;
    AmazonManagedKafkaEventSourceConfig?: {
      ConsumerGroupId?: string;
      SchemaRegistryConfig?: {
        SchemaRegistryURI?: string;
        EventRecordFormat?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
        AccessConfigs?: Array<{
          Type?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
          URI?: string;
        }>;
        SchemaValidationConfigs?: Array<{
          Attribute?: eventSourceMapping.EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
        }>;
      };
    };
    SelfManagedKafkaEventSourceConfig?: {
      ConsumerGroupId?: string;
      SchemaRegistryConfig?: {
        SchemaRegistryURI?: string;
        EventRecordFormat?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
        AccessConfigs?: Array<{
          Type?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
          URI?: string;
        }>;
        SchemaValidationConfigs?: Array<{
          Attribute?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
        }>;
      };
      ConsumptionMode?: eventSourceMapping.EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
    };
    DocumentDBEventSourceConfig?: {
      DatabaseName?: string;
      CollectionName?: string;
      FullDocument?: eventSourceMapping.EventSourceMappingDocumentDBEventSourceConfigFullDocument;
    };
    EventSourceMappingArn: string;
    ProvisionedPollerConfig?: {
      MinimumPollers?: number;
      MaximumPollers?: number;
      PollerGroupName?: string;
    };
  }>;
  NextMarker?: string;
};

/** The input of the method `createFunction`. */
export type CreateFunctionInput = {
  FunctionName: string;
  Runtime?: function_.FunctionRuntime;
  Role: string;
  Handler?: string;
  Code: {
    ZipFile?: Uint8Array;
    S3Bucket?: string;
    S3Key?: string;
    S3ObjectVersion?: string;
    S3ObjectStorageMode?: function_.FunctionCodeS3ObjectStorageMode;
    ImageUri?: string;
    SourceKMSKeyArn?: string;
  };
  Description?: string;
  Timeout?: number;
  MemorySize?: number;
  Publish?: boolean;
  PublishTo?: "LATEST_PUBLISHED";
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
  };
  PackageType?: function_.FunctionPackageType;
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: { Variables?: Record<string, string> };
  KMSKeyArn?: string;
  TracingConfig?: { Mode?: function_.FunctionTracingConfigMode };
  Tags?: Record<string, string>;
  Layers?: Array<string>;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  CodeSigningConfigArn?: string;
  ImageConfig?: {
    EntryPoint?: Array<string>;
    Command?: Array<string>;
    WorkingDirectory?: string;
  };
  Architectures?: Array<function_.FunctionArchitectures>;
  EphemeralStorage?: { Size: number };
  SnapStart?: { ApplyOn?: function_.FunctionSnapStartApplyOn };
  LoggingConfig?: {
    LogFormat?: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup?: string;
  };
  TenancyConfig?: {
    TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
  };
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays?: number;
    ExecutionTimeout: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
};

/** What the method `createFunction` returns. */
export type CreateFunctionOutput = {
  FunctionName: string;
  FunctionArn: string;
  Runtime?: function_.FunctionRuntime;
  Role: string;
  Handler?: string;
  CodeSize: number;
  Description: string;
  Timeout: number;
  MemorySize: number;
  LastModified: string;
  CodeSha256: string;
  Version: string;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
    VpcId: string;
  };
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: {
    Variables?: Record<string, string>;
    Error?: { ErrorCode: string; Message: string };
  };
  KMSKeyArn?: string;
  TracingConfig: { Mode: function_.FunctionTracingConfigMode };
  MasterArn?: string;
  RevisionId: string;
  Layers?: Array<{
    Arn?: string;
    CodeSize: number;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
  }>;
  State: function_.FunctionState;
  StateReason?: string;
  StateReasonCode?: function_.FunctionStateReasonCode;
  LastUpdateStatus?: function_.FunctionLastUpdateStatus;
  LastUpdateStatusReason?: string;
  LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  SigningProfileVersionArn?: string;
  SigningJobArn?: string;
  PackageType: function_.FunctionPackageType;
  ImageConfigResponse?: {
    ImageConfig?: {
      EntryPoint?: Array<string>;
      Command?: Array<string>;
      WorkingDirectory?: string;
    };
    Error?: { ErrorCode: string; Message: string };
  };
  Architectures: Array<function_.FunctionArchitectures>;
  EphemeralStorage: { Size: number };
  SnapStart: {
    ApplyOn: function_.FunctionSnapStartApplyOn;
    OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
  };
  RuntimeVersionConfig: {
    RuntimeVersionArn: string;
    Error?: { ErrorCode: string; Message: string };
  };
  LoggingConfig: {
    LogFormat: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup: string;
  };
  TenancyConfig?: {
    TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
  ConfigSha256?: string;
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays: number;
    ExecutionTimeout?: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
};

/** The input of the method `getFunction`. */
export type GetFunctionInput = { FunctionName: string; Qualifier?: string };

/** What the method `getFunction` returns. */
export type GetFunctionOutput = {
  Configuration: {
    FunctionName: string;
    FunctionArn: string;
    Runtime?: function_.FunctionRuntime;
    Role: string;
    Handler?: string;
    CodeSize: number;
    Description: string;
    Timeout: number;
    MemorySize: number;
    LastModified: string;
    CodeSha256: string;
    Version: string;
    VpcConfig?: {
      SubnetIds?: Array<string>;
      SecurityGroupIds?: Array<string>;
      Ipv6AllowedForDualStack?: boolean;
      VpcId: string;
    };
    DeadLetterConfig?: { TargetArn?: string };
    Environment?: {
      Variables?: Record<string, string>;
      Error?: { ErrorCode: string; Message: string };
    };
    KMSKeyArn?: string;
    TracingConfig: { Mode: function_.FunctionTracingConfigMode };
    MasterArn?: string;
    RevisionId: string;
    Layers?: Array<{
      Arn?: string;
      CodeSize: number;
      SigningProfileVersionArn?: string;
      SigningJobArn?: string;
    }>;
    State: function_.FunctionState;
    StateReason?: string;
    StateReasonCode?: function_.FunctionStateReasonCode;
    LastUpdateStatus?: function_.FunctionLastUpdateStatus;
    LastUpdateStatusReason?: string;
    LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
    FileSystemConfigs?: Array<{
      Arn: string;
      LocalMountPath: string;
      S3FilesConfig?: {
        DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
      };
    }>;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
    PackageType: function_.FunctionPackageType;
    ImageConfigResponse?: {
      ImageConfig?: {
        EntryPoint?: Array<string>;
        Command?: Array<string>;
        WorkingDirectory?: string;
      };
      Error?: { ErrorCode: string; Message: string };
    };
    Architectures: Array<function_.FunctionArchitectures>;
    EphemeralStorage: { Size: number };
    SnapStart: {
      ApplyOn: function_.FunctionSnapStartApplyOn;
      OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
    };
    RuntimeVersionConfig: {
      RuntimeVersionArn: string;
      Error?: { ErrorCode: string; Message: string };
    };
    LoggingConfig: {
      LogFormat: function_.FunctionLoggingConfigLogFormat;
      ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
      SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
      LogGroup: string;
    };
    TenancyConfig?: {
      TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
    };
    CapacityProviderConfig?: {
      LambdaManagedInstancesCapacityProviderConfig: {
        CapacityProviderArn: string;
        PerExecutionEnvironmentMaxConcurrency?: number;
        ExecutionEnvironmentMemoryGiBPerVCpu?: number;
      };
    };
    ConfigSha256?: string;
    DurableConfig?: {
      KMSKeyArn?: string;
      RetentionPeriodInDays: number;
      ExecutionTimeout?: number;
    };
    RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
    AcceleratorConfig?: {
      AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
    };
  };
  Code: {
    RepositoryType: string;
    Location: string;
    ImageUri?: string;
    ResolvedImageUri?: string;
    ResolvedS3Object?: {
      S3Bucket: string;
      S3Key: string;
      S3ObjectVersion: string;
    };
    SourceKMSKeyArn?: string;
    Error?: { ErrorCode: string; Message: string };
  };
  Tags?: Record<string, string>;
  TagsError?: { ErrorCode: string; Message: string };
  Concurrency?: { ReservedConcurrentExecutions?: number };
};

/** The input of the method `getFunctionConfiguration`. */
export type GetFunctionConfigurationInput = {
  FunctionName: string;
  Qualifier?: string;
};

/** What the method `getFunctionConfiguration` returns. */
export type GetFunctionConfigurationOutput = {
  FunctionName: string;
  FunctionArn: string;
  Runtime?: function_.FunctionRuntime;
  Role: string;
  Handler?: string;
  CodeSize: number;
  Description: string;
  Timeout: number;
  MemorySize: number;
  LastModified: string;
  CodeSha256: string;
  Version: string;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
    VpcId: string;
  };
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: {
    Variables?: Record<string, string>;
    Error?: { ErrorCode: string; Message: string };
  };
  KMSKeyArn?: string;
  TracingConfig: { Mode: function_.FunctionTracingConfigMode };
  MasterArn?: string;
  RevisionId: string;
  Layers?: Array<{
    Arn?: string;
    CodeSize: number;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
  }>;
  State: function_.FunctionState;
  StateReason?: string;
  StateReasonCode?: function_.FunctionStateReasonCode;
  LastUpdateStatus?: function_.FunctionLastUpdateStatus;
  LastUpdateStatusReason?: string;
  LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  SigningProfileVersionArn?: string;
  SigningJobArn?: string;
  PackageType: function_.FunctionPackageType;
  ImageConfigResponse?: {
    ImageConfig?: {
      EntryPoint?: Array<string>;
      Command?: Array<string>;
      WorkingDirectory?: string;
    };
    Error?: { ErrorCode: string; Message: string };
  };
  Architectures: Array<function_.FunctionArchitectures>;
  EphemeralStorage: { Size: number };
  SnapStart: {
    ApplyOn: function_.FunctionSnapStartApplyOn;
    OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
  };
  RuntimeVersionConfig: {
    RuntimeVersionArn: string;
    Error?: { ErrorCode: string; Message: string };
  };
  LoggingConfig: {
    LogFormat: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup: string;
  };
  TenancyConfig?: {
    TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
  ConfigSha256?: string;
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays: number;
    ExecutionTimeout?: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
};

/** The input of the method `updateFunctionConfiguration`. */
export type UpdateFunctionConfigurationInput = {
  FunctionName: string;
  Role?: string;
  Handler?: string;
  Description?: string;
  Timeout?: number;
  MemorySize?: number;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
  };
  Environment?: { Variables?: Record<string, string> };
  Runtime?: function_.FunctionRuntime;
  DeadLetterConfig?: { TargetArn?: string };
  KMSKeyArn?: string;
  TracingConfig?: { Mode?: function_.FunctionTracingConfigMode };
  RevisionId?: string;
  Layers?: Array<string>;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  ImageConfig?: {
    EntryPoint?: Array<string>;
    Command?: Array<string>;
    WorkingDirectory?: string;
  };
  EphemeralStorage?: { Size: number };
  SnapStart?: { ApplyOn?: function_.FunctionSnapStartApplyOn };
  LoggingConfig?: {
    LogFormat?: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup?: string;
  };
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays?: number;
    ExecutionTimeout?: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
};

/** What the method `updateFunctionConfiguration` returns. */
export type UpdateFunctionConfigurationOutput = {
  FunctionName: string;
  FunctionArn: string;
  Runtime?: function_.FunctionRuntime;
  Role: string;
  Handler?: string;
  CodeSize: number;
  Description: string;
  Timeout: number;
  MemorySize: number;
  LastModified: string;
  CodeSha256: string;
  Version: string;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
    VpcId: string;
  };
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: {
    Variables?: Record<string, string>;
    Error?: { ErrorCode: string; Message: string };
  };
  KMSKeyArn?: string;
  TracingConfig: { Mode: function_.FunctionTracingConfigMode };
  MasterArn?: string;
  RevisionId: string;
  Layers?: Array<{
    Arn?: string;
    CodeSize: number;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
  }>;
  State: function_.FunctionState;
  StateReason?: string;
  StateReasonCode?: function_.FunctionStateReasonCode;
  LastUpdateStatus?: function_.FunctionLastUpdateStatus;
  LastUpdateStatusReason?: string;
  LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  SigningProfileVersionArn?: string;
  SigningJobArn?: string;
  PackageType: function_.FunctionPackageType;
  ImageConfigResponse?: {
    ImageConfig?: {
      EntryPoint?: Array<string>;
      Command?: Array<string>;
      WorkingDirectory?: string;
    };
    Error?: { ErrorCode: string; Message: string };
  };
  Architectures: Array<function_.FunctionArchitectures>;
  EphemeralStorage: { Size: number };
  SnapStart: {
    ApplyOn: function_.FunctionSnapStartApplyOn;
    OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
  };
  RuntimeVersionConfig: {
    RuntimeVersionArn: string;
    Error?: { ErrorCode: string; Message: string };
  };
  LoggingConfig: {
    LogFormat: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup: string;
  };
  TenancyConfig?: {
    TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
  ConfigSha256?: string;
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays: number;
    ExecutionTimeout?: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
};

/** The input of the method `updateFunctionCode`. */
export type UpdateFunctionCodeInput = {
  FunctionName: string;
  ZipFile?: Uint8Array;
  S3Bucket?: string;
  S3Key?: string;
  S3ObjectVersion?: string;
  S3ObjectStorageMode?: function_.FunctionCodeS3ObjectStorageMode;
  ImageUri?: string;
  SourceKMSKeyArn?: string;
  Architectures?: Array<function_.FunctionArchitectures>;
  Publish?: boolean;
  PublishTo?: "LATEST_PUBLISHED";
  DryRun?: boolean;
  RevisionId?: string;
};

/** What the method `updateFunctionCode` returns. */
export type UpdateFunctionCodeOutput = {
  FunctionName: string;
  FunctionArn: string;
  Runtime?: function_.FunctionRuntime;
  Role: string;
  Handler?: string;
  CodeSize: number;
  Description: string;
  Timeout: number;
  MemorySize: number;
  LastModified: string;
  CodeSha256: string;
  Version: string;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
    VpcId: string;
  };
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: {
    Variables?: Record<string, string>;
    Error?: { ErrorCode: string; Message: string };
  };
  KMSKeyArn?: string;
  TracingConfig: { Mode: function_.FunctionTracingConfigMode };
  MasterArn?: string;
  RevisionId: string;
  Layers?: Array<{
    Arn?: string;
    CodeSize: number;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
  }>;
  State: function_.FunctionState;
  StateReason?: string;
  StateReasonCode?: function_.FunctionStateReasonCode;
  LastUpdateStatus?: function_.FunctionLastUpdateStatus;
  LastUpdateStatusReason?: string;
  LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
  FileSystemConfigs?: Array<{
    Arn: string;
    LocalMountPath: string;
    S3FilesConfig?: {
      DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  SigningProfileVersionArn?: string;
  SigningJobArn?: string;
  PackageType: function_.FunctionPackageType;
  ImageConfigResponse?: {
    ImageConfig?: {
      EntryPoint?: Array<string>;
      Command?: Array<string>;
      WorkingDirectory?: string;
    };
    Error?: { ErrorCode: string; Message: string };
  };
  Architectures: Array<function_.FunctionArchitectures>;
  EphemeralStorage: { Size: number };
  SnapStart: {
    ApplyOn: function_.FunctionSnapStartApplyOn;
    OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
  };
  RuntimeVersionConfig: {
    RuntimeVersionArn: string;
    Error?: { ErrorCode: string; Message: string };
  };
  LoggingConfig: {
    LogFormat: function_.FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
    LogGroup: string;
  };
  TenancyConfig?: {
    TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig: {
      CapacityProviderArn: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
  ConfigSha256?: string;
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays: number;
    ExecutionTimeout?: number;
  };
  RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
  };
};

/** The input of the method `deleteFunction`. */
export type DeleteFunctionInput = { FunctionName: string; Qualifier?: string };

/** What the method `deleteFunction` returns. */
export type DeleteFunctionOutput = { StatusCode: number };

/** The input of the method `listFunctions`. */
export type ListFunctionsInput = {
  MasterRegion?: string;
  FunctionVersion?: "ALL";
  Marker?: string;
  MaxItems?: number;
};

/** What the method `listFunctions` returns. */
export type ListFunctionsOutput = {
  Functions: Array<{
    FunctionName: string;
    FunctionArn: string;
    Runtime?: function_.FunctionRuntime;
    Role: string;
    Handler?: string;
    CodeSize: number;
    Description: string;
    Timeout: number;
    MemorySize: number;
    LastModified: string;
    CodeSha256: string;
    Version: string;
    VpcConfig?: {
      SubnetIds?: Array<string>;
      SecurityGroupIds?: Array<string>;
      Ipv6AllowedForDualStack?: boolean;
      VpcId: string;
    };
    DeadLetterConfig?: { TargetArn?: string };
    Environment?: {
      Variables?: Record<string, string>;
      Error?: { ErrorCode: string; Message: string };
    };
    KMSKeyArn?: string;
    TracingConfig: { Mode: function_.FunctionTracingConfigMode };
    MasterArn?: string;
    RevisionId: string;
    Layers?: Array<{
      Arn?: string;
      CodeSize: number;
      SigningProfileVersionArn?: string;
      SigningJobArn?: string;
    }>;
    State: function_.FunctionState;
    StateReason?: string;
    StateReasonCode?: function_.FunctionStateReasonCode;
    LastUpdateStatus?: function_.FunctionLastUpdateStatus;
    LastUpdateStatusReason?: string;
    LastUpdateStatusReasonCode?: function_.FunctionLastUpdateStatusReasonCode;
    FileSystemConfigs?: Array<{
      Arn: string;
      LocalMountPath: string;
      S3FilesConfig?: {
        DirectS3Read?: function_.FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
      };
    }>;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
    PackageType: function_.FunctionPackageType;
    ImageConfigResponse?: {
      ImageConfig?: {
        EntryPoint?: Array<string>;
        Command?: Array<string>;
        WorkingDirectory?: string;
      };
      Error?: { ErrorCode: string; Message: string };
    };
    Architectures: Array<function_.FunctionArchitectures>;
    EphemeralStorage: { Size: number };
    SnapStart: {
      ApplyOn: function_.FunctionSnapStartApplyOn;
      OptimizationStatus: function_.FunctionSnapStartOptimizationStatus;
    };
    RuntimeVersionConfig: {
      RuntimeVersionArn: string;
      Error?: { ErrorCode: string; Message: string };
    };
    LoggingConfig: {
      LogFormat: function_.FunctionLoggingConfigLogFormat;
      ApplicationLogLevel?: function_.FunctionLoggingConfigApplicationLogLevel;
      SystemLogLevel?: function_.FunctionLoggingConfigSystemLogLevel;
      LogGroup: string;
    };
    TenancyConfig?: {
      TenantIsolationMode: function_.FunctionTenancyConfigTenantIsolationMode;
    };
    CapacityProviderConfig?: {
      LambdaManagedInstancesCapacityProviderConfig: {
        CapacityProviderArn: string;
        PerExecutionEnvironmentMaxConcurrency?: number;
        ExecutionEnvironmentMemoryGiBPerVCpu?: number;
      };
    };
    ConfigSha256?: string;
    DurableConfig?: {
      KMSKeyArn?: string;
      RetentionPeriodInDays: number;
      ExecutionTimeout?: number;
    };
    RuntimeConfig?: { RuntimeArn: string; RuntimeAlias: string };
    AcceleratorConfig?: {
      AcceleratorMemorySize: function_.FunctionAcceleratorConfigAcceleratorMemorySize;
    };
  }>;
  NextMarker?: string;
};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  Resource: string;
  Tags: Record<string, string>;
};

/** What the method `tagResource` returns. */
export type TagResourceOutput = {};

/** The input of the method `untagResource`. */
export type UntagResourceInput = { Resource: string; TagKeys: Array<string> };

/** What the method `untagResource` returns. */
export type UntagResourceOutput = {};

/** The input of the method `listTags`. */
export type ListTagsInput = { Resource: string };

/** What the method `listTags` returns. */
export type ListTagsOutput = { Tags?: Record<string, string> };

/** The input of the method `putFunctionCodeSigningConfig`. */
export type PutFunctionCodeSigningConfigInput = {
  FunctionName: string;
  CodeSigningConfigArn: string;
};

/** What the method `putFunctionCodeSigningConfig` returns. */
export type PutFunctionCodeSigningConfigOutput = {
  CodeSigningConfigArn?: string;
  FunctionName: string;
};

/** The input of the method `getFunctionCodeSigningConfig`. */
export type GetFunctionCodeSigningConfigInput = { FunctionName: string };

/** What the method `getFunctionCodeSigningConfig` returns. */
export type GetFunctionCodeSigningConfigOutput = {
  CodeSigningConfigArn?: string;
  FunctionName: string;
};

/** The input of the method `deleteFunctionCodeSigningConfig`. */
export type DeleteFunctionCodeSigningConfigInput = { FunctionName: string };

/** What the method `deleteFunctionCodeSigningConfig` returns. */
export type DeleteFunctionCodeSigningConfigOutput = {};

/** The input of the method `putFunctionRecursionConfig`. */
export type PutFunctionRecursionConfigInput = {
  FunctionName: string;
  RecursiveLoop: function_.FunctionRecursiveLoop;
};

/** What the method `putFunctionRecursionConfig` returns. */
export type PutFunctionRecursionConfigOutput = {
  RecursiveLoop: function_.FunctionRecursiveLoop;
};

/** The input of the method `getFunctionRecursionConfig`. */
export type GetFunctionRecursionConfigInput = { FunctionName: string };

/** What the method `getFunctionRecursionConfig` returns. */
export type GetFunctionRecursionConfigOutput = {
  RecursiveLoop: function_.FunctionRecursiveLoop;
};

/** The input of the method `putRuntimeManagementConfig`. */
export type PutRuntimeManagementConfigInput = {
  FunctionName: string;
  Qualifier?: string;
  UpdateRuntimeOn: function_.FunctionUpdateRuntimeOn;
  RuntimeVersionArn?: string;
};

/** What the method `putRuntimeManagementConfig` returns. */
export type PutRuntimeManagementConfigOutput = {
  UpdateRuntimeOn: function_.FunctionUpdateRuntimeOn;
  FunctionArn: string;
  RuntimeVersionArn?: string;
};

/** The input of the method `getRuntimeManagementConfig`. */
export type GetRuntimeManagementConfigInput = {
  FunctionName: string;
  Qualifier?: string;
};

/** What the method `getRuntimeManagementConfig` returns. */
export type GetRuntimeManagementConfigOutput = {
  UpdateRuntimeOn: function_.FunctionUpdateRuntimeOn;
  FunctionArn: string;
  RuntimeVersionArn?: string;
};

/** The input of the method `putFunctionConcurrency`. */
export type PutFunctionConcurrencyInput = {
  FunctionName: string;
  ReservedConcurrentExecutions: number;
};

/** What the method `putFunctionConcurrency` returns. */
export type PutFunctionConcurrencyOutput = {
  ReservedConcurrentExecutions?: number;
};

/** The input of the method `getFunctionConcurrency`. */
export type GetFunctionConcurrencyInput = { FunctionName: string };

/** What the method `getFunctionConcurrency` returns. */
export type GetFunctionConcurrencyOutput = {
  ReservedConcurrentExecutions?: number;
};

/** The input of the method `deleteFunctionConcurrency`. */
export type DeleteFunctionConcurrencyInput = { FunctionName: string };

/** What the method `deleteFunctionConcurrency` returns. */
export type DeleteFunctionConcurrencyOutput = {};

/** The input of the method `addPermission`. */
export type AddPermissionInput = {
  FunctionName: string;
  StatementId: string;
  Action: string;
  Principal: string;
  SourceArn?: string;
  FunctionUrlAuthType?: permission.PermissionFunctionUrlAuthType;
  InvokedViaFunctionUrl?: boolean;
  SourceAccount?: string;
  EventSourceToken?: string;
  Qualifier?: string;
  RevisionId?: string;
  PrincipalOrgID?: string;
};

/** What the method `addPermission` returns. */
export type AddPermissionOutput = { Statement: string };

/** The input of the method `removePermission`. */
export type RemovePermissionInput = {
  FunctionName: string;
  StatementId: string;
  Qualifier?: string;
  RevisionId?: string;
};

/** What the method `removePermission` returns. */
export type RemovePermissionOutput = {};

/** The input of the method `getPolicy`. */
export type GetPolicyInput = { FunctionName: string; Qualifier?: string };

/** What the method `getPolicy` returns. */
export type GetPolicyOutput = { Policy: string; RevisionId: string };

const method = serviceMethod("lambda");

/**
 * A client of AWS Lambda, such as `new Lambda({ region })`. It sends each
 * call with the AWS SDK v3's `LambdaClient`. A method returns the SDK's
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
export class Lambda extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new LambdaClient(sdkOptions(options)), options);
  }

  /** `CreateEventSourceMapping` */
  readonly createEventSourceMapping = method<
    CreateEventSourceMappingInput,
    CreateEventSourceMappingOutput,
    Errors<"createEventSourceMapping">
  >(
    this,
    "CreateEventSourceMapping",
    errors.createEventSourceMapping,
    (input) => new CreateEventSourceMappingCommand(input),
  );

  /** `GetEventSourceMapping` */
  readonly getEventSourceMapping = method<
    GetEventSourceMappingInput,
    GetEventSourceMappingOutput,
    Errors<"getEventSourceMapping">
  >(
    this,
    "GetEventSourceMapping",
    errors.getEventSourceMapping,
    (input) => new GetEventSourceMappingCommand(input),
  );

  /** `UpdateEventSourceMapping` */
  readonly updateEventSourceMapping = method<
    UpdateEventSourceMappingInput,
    UpdateEventSourceMappingOutput,
    Errors<"updateEventSourceMapping">
  >(
    this,
    "UpdateEventSourceMapping",
    errors.updateEventSourceMapping,
    (input) => new UpdateEventSourceMappingCommand(input),
  );

  /** `DeleteEventSourceMapping` */
  readonly deleteEventSourceMapping = method<
    DeleteEventSourceMappingInput,
    DeleteEventSourceMappingOutput,
    Errors<"deleteEventSourceMapping">
  >(
    this,
    "DeleteEventSourceMapping",
    errors.deleteEventSourceMapping,
    (input) => new DeleteEventSourceMappingCommand(input),
  );

  /** `ListEventSourceMappings` */
  readonly listEventSourceMappings = method<
    ListEventSourceMappingsInput,
    ListEventSourceMappingsOutput,
    Errors<"listEventSourceMappings">
  >(
    this,
    "ListEventSourceMappings",
    errors.listEventSourceMappings,
    (input) => new ListEventSourceMappingsCommand(input),
  );

  /** `CreateFunction` */
  readonly createFunction = method<
    CreateFunctionInput,
    CreateFunctionOutput,
    Errors<"createFunction">
  >(
    this,
    "CreateFunction",
    errors.createFunction,
    (input) =>
      new CreateFunctionCommand({
        Runtime: undefined,
        Handler: undefined,
        ...input,
      }),
  );

  /** `GetFunction` */
  readonly getFunction = method<
    GetFunctionInput,
    GetFunctionOutput,
    Errors<"getFunction">
  >(
    this,
    "GetFunction",
    errors.getFunction,
    (input) => new GetFunctionCommand(input),
  );

  /** `GetFunctionConfiguration` */
  readonly getFunctionConfiguration = method<
    GetFunctionConfigurationInput,
    GetFunctionConfigurationOutput,
    Errors<"getFunctionConfiguration">
  >(
    this,
    "GetFunctionConfiguration",
    errors.getFunctionConfiguration,
    (input) => new GetFunctionConfigurationCommand(input),
  );

  /** `UpdateFunctionConfiguration` */
  readonly updateFunctionConfiguration = method<
    UpdateFunctionConfigurationInput,
    UpdateFunctionConfigurationOutput,
    Errors<"updateFunctionConfiguration">
  >(
    this,
    "UpdateFunctionConfiguration",
    errors.updateFunctionConfiguration,
    (input) =>
      new UpdateFunctionConfigurationCommand({
        Handler: undefined,
        Runtime: undefined,
        ...input,
      }),
  );

  /** `UpdateFunctionCode` */
  readonly updateFunctionCode = method<
    UpdateFunctionCodeInput,
    UpdateFunctionCodeOutput,
    Errors<"updateFunctionCode">
  >(
    this,
    "UpdateFunctionCode",
    errors.updateFunctionCode,
    (input) => new UpdateFunctionCodeCommand(input),
  );

  /** `DeleteFunction` */
  readonly deleteFunction = method<
    DeleteFunctionInput,
    DeleteFunctionOutput,
    Errors<"deleteFunction">
  >(
    this,
    "DeleteFunction",
    errors.deleteFunction,
    (input) => new DeleteFunctionCommand(input),
  );

  /** `ListFunctions` */
  readonly listFunctions = method<
    ListFunctionsInput,
    ListFunctionsOutput,
    Errors<"listFunctions">
  >(
    this,
    "ListFunctions",
    errors.listFunctions,
    (input) => new ListFunctionsCommand(input),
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

  /** `ListTags` */
  readonly listTags = method<ListTagsInput, ListTagsOutput, Errors<"listTags">>(
    this,
    "ListTags",
    errors.listTags,
    (input) => new ListTagsCommand(input),
  );

  /** `PutFunctionCodeSigningConfig` */
  readonly putFunctionCodeSigningConfig = method<
    PutFunctionCodeSigningConfigInput,
    PutFunctionCodeSigningConfigOutput,
    Errors<"putFunctionCodeSigningConfig">
  >(
    this,
    "PutFunctionCodeSigningConfig",
    errors.putFunctionCodeSigningConfig,
    (input) => new PutFunctionCodeSigningConfigCommand(input),
  );

  /** `GetFunctionCodeSigningConfig` */
  readonly getFunctionCodeSigningConfig = method<
    GetFunctionCodeSigningConfigInput,
    GetFunctionCodeSigningConfigOutput,
    Errors<"getFunctionCodeSigningConfig">
  >(
    this,
    "GetFunctionCodeSigningConfig",
    errors.getFunctionCodeSigningConfig,
    (input) => new GetFunctionCodeSigningConfigCommand(input),
  );

  /** `DeleteFunctionCodeSigningConfig` */
  readonly deleteFunctionCodeSigningConfig = method<
    DeleteFunctionCodeSigningConfigInput,
    DeleteFunctionCodeSigningConfigOutput,
    Errors<"deleteFunctionCodeSigningConfig">
  >(
    this,
    "DeleteFunctionCodeSigningConfig",
    errors.deleteFunctionCodeSigningConfig,
    (input) => new DeleteFunctionCodeSigningConfigCommand(input),
  );

  /** `PutFunctionRecursionConfig` */
  readonly putFunctionRecursionConfig = method<
    PutFunctionRecursionConfigInput,
    PutFunctionRecursionConfigOutput,
    Errors<"putFunctionRecursionConfig">
  >(
    this,
    "PutFunctionRecursionConfig",
    errors.putFunctionRecursionConfig,
    (input) => new PutFunctionRecursionConfigCommand(input),
  );

  /** `GetFunctionRecursionConfig` */
  readonly getFunctionRecursionConfig = method<
    GetFunctionRecursionConfigInput,
    GetFunctionRecursionConfigOutput,
    Errors<"getFunctionRecursionConfig">
  >(
    this,
    "GetFunctionRecursionConfig",
    errors.getFunctionRecursionConfig,
    (input) => new GetFunctionRecursionConfigCommand(input),
  );

  /** `PutRuntimeManagementConfig` */
  readonly putRuntimeManagementConfig = method<
    PutRuntimeManagementConfigInput,
    PutRuntimeManagementConfigOutput,
    Errors<"putRuntimeManagementConfig">
  >(
    this,
    "PutRuntimeManagementConfig",
    errors.putRuntimeManagementConfig,
    (input) =>
      new PutRuntimeManagementConfigCommand({
        RuntimeVersionArn: undefined,
        ...input,
      }),
  );

  /** `GetRuntimeManagementConfig` */
  readonly getRuntimeManagementConfig = method<
    GetRuntimeManagementConfigInput,
    GetRuntimeManagementConfigOutput,
    Errors<"getRuntimeManagementConfig">
  >(
    this,
    "GetRuntimeManagementConfig",
    errors.getRuntimeManagementConfig,
    (input) => new GetRuntimeManagementConfigCommand(input),
  );

  /** `PutFunctionConcurrency` */
  readonly putFunctionConcurrency = method<
    PutFunctionConcurrencyInput,
    PutFunctionConcurrencyOutput,
    Errors<"putFunctionConcurrency">
  >(
    this,
    "PutFunctionConcurrency",
    errors.putFunctionConcurrency,
    (input) => new PutFunctionConcurrencyCommand(input),
  );

  /** `GetFunctionConcurrency` */
  readonly getFunctionConcurrency = method<
    GetFunctionConcurrencyInput,
    GetFunctionConcurrencyOutput,
    Errors<"getFunctionConcurrency">
  >(
    this,
    "GetFunctionConcurrency",
    errors.getFunctionConcurrency,
    (input) => new GetFunctionConcurrencyCommand(input),
  );

  /** `DeleteFunctionConcurrency` */
  readonly deleteFunctionConcurrency = method<
    DeleteFunctionConcurrencyInput,
    DeleteFunctionConcurrencyOutput,
    Errors<"deleteFunctionConcurrency">
  >(
    this,
    "DeleteFunctionConcurrency",
    errors.deleteFunctionConcurrency,
    (input) => new DeleteFunctionConcurrencyCommand(input),
  );

  /** `AddPermission` */
  readonly addPermission = method<
    AddPermissionInput,
    AddPermissionOutput,
    Errors<"addPermission">
  >(
    this,
    "AddPermission",
    errors.addPermission,
    (input) => new AddPermissionCommand(input),
  );

  /** `RemovePermission` */
  readonly removePermission = method<
    RemovePermissionInput,
    RemovePermissionOutput,
    Errors<"removePermission">
  >(
    this,
    "RemovePermission",
    errors.removePermission,
    (input) => new RemovePermissionCommand(input),
  );

  /** `GetPolicy` */
  readonly getPolicy = method<
    GetPolicyInput,
    GetPolicyOutput,
    Errors<"getPolicy">
  >(
    this,
    "GetPolicy",
    errors.getPolicy,
    (input) => new GetPolicyCommand(input),
  );
}
