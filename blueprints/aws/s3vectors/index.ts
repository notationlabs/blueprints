// Generated from the blueprints of aws/s3vectors by `pok generate`. Do not edit.

import {
  S3VectorsClient,
  PutVectorBucketPolicyCommand,
  GetVectorBucketPolicyCommand,
  DeleteVectorBucketPolicyCommand,
  CreateVectorBucketCommand,
  GetVectorBucketCommand,
  ListVectorBucketsCommand,
  PutVectorBucketDefaultIndexModeCommand,
  GetVectorBucketLoggingCommand,
  PutVectorBucketLoggingCommand,
  ListTagsForResourceCommand,
  TagResourceCommand,
  UntagResourceCommand,
  DeleteVectorBucketCommand,
  CreateIndexCommand,
  GetIndexCommand,
  ListIndexesCommand,
  UpdateIndexModeCommand,
  UpdateMetadataConfigurationCommand,
  DeleteIndexCommand,
  PutVectorsCommand,
  GetVectorsCommand,
  ListVectorsCommand,
  QueryVectorsCommand,
  DeleteVectorsCommand,
} from "@aws-sdk/client-s3vectors";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as vectorBucket from "./vector-bucket.ts";
import type * as index from "./vector-index.ts";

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

export type AwsDocument =
  | null
  | boolean
  | number
  | string
  | AwsDocument[]
  | { [key: string]: AwsDocument };

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  putVectorBucketPolicy: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/policy' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "The provided policy is malformed or invalid",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Invalid principal in policy",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  getVectorBucketPolicy: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket policy could not be found",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  deleteVectorBucketPolicy: [
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  createVectorBucket: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketName' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Invalid vector bucket name",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/vectorBucketName' failed to satisfy constraint: Member must have length between 3 and 63, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "kmsKeyArn must be specified when sseType is set to aws:kms",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/encryptionConfiguration/kmsKeyArn' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "kmsKeyArn must not be specified when sseType is AES256.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message: "Key '{arn}' does not exist (kms_request_id={requestId})",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "System tags cannot be added/updated by requester",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags' failed to satisfy constraint: Member must have length between 1 and 128, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/tags' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Too many tags specified",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags/{key}' failed to satisfy constraint: Member must have length between 0 and 256, inclusive",
    },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 409,
      message: "A vector bucket with the specified name already exists",
    },
    { kind: "quota", code: "ServiceQuotaExceededException", status: 402 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  getVectorBucket: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  listVectorBuckets: [
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  putVectorBucketDefaultIndexMode: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/defaultIndexMode' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "defaultIndexMode cannot be set to CLASSIC because this vector bucket does not support CLASSIC mode",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  getVectorBucketLogging: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  putVectorBucketLogging: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus/loggingEnabled/targetBucket' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "The target bucket must not have Object Lock enabled.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "The source and target bucket must be in the same region.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "The target bucket default encryption must not use SSE-KMS or DSSE-KMS.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "The target bucket for logging does not exist.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus/loggingEnabled/targetPrefix' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "The target prefix is invalid or exceeds the maximum allowed size.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus/loggingEnabled/targetObjectKeyFormat' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus/loggingEnabled/targetObjectKeyFormat/partitionedPrefix' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectorBucketLoggingStatus/loggingEnabled/targetObjectKeyFormat/partitionedPrefix/partitionDateSource' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  listTagsForResource: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified {resource} could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/tags' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "System tags cannot be added/updated by requester",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags' failed to satisfy constraint: Member must have length between 1 and 128, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/tags' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Tags must not be empty",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Too many tags specified",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags/{key}' failed to satisfy constraint: Member must have length between 0 and 256, inclusive",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified {resource} could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  untagResource: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified {resource} could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  deleteVectorBucket: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  createIndex: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified vector bucket could not be found",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/indexName' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Invalid index name",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/indexName' failed to satisfy constraint: Member must have length between 3 and 63, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/dataType' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/dimension' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/dimension' failed to satisfy constraint: Member must be between 1 and 4096, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/distanceMetric' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "kmsKeyArn must be specified when sseType is set to aws:kms",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/encryptionConfiguration/kmsKeyArn' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "kmsKeyArn must not be specified when sseType is AES256.",
    },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message: "Key '{arn}' does not exist (kms_request_id={requestId})",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "metadataConfiguration must not contain duplicate keys",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/metadataConfiguration/nonFilterableMetadataKeys/{index}' failed to satisfy constraint: Member must have length between 1 and 63, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Total number of nonFilterableMetadataKeys exceeds the maximum allowed",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "status is a read-only field and cannot be specified in the request",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Total number of textSearchConfigurations exceeds the maximum allowed",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "textSearchConfigurations must not configure the same metadataKey more than once",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/metadataConfiguration/textSearchConfigurations/0/metadataKey' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/{change}/textSearchConfigurations/{index}/metadataKey' failed to satisfy constraint: Member must have length between 1 and 63, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "System tags cannot be added/updated by requester",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags' failed to satisfy constraint: Member must have length between 1 and 128, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/tags' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Too many tags specified",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/tags/{key}' failed to satisfy constraint: Member must have length between 0 and 256, inclusive",
    },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 409,
      message: "An index with the specified name already exists",
    },
    { kind: "quota", code: "ServiceQuotaExceededException", status: 402 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  getIndex: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified index could not be found",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  listIndexes: [
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  updateIndexMode: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/indexMode' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "indexMode cannot be set to CLASSIC because the vector bucket does not support CLASSIC mode",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified index could not be found",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  updateMetadataConfiguration: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At least one metadata configuration change must be specified",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "A text search configuration already exists for the specified metadataKey",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "A text search configuration does not exist for the specified metadataKey",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "status is a read-only field and cannot be specified in the request",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Total number of textSearchConfigurations exceeds the maximum allowed",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "textSearchConfigurations must not configure the same metadataKey more than once",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/{change}/textSearchConfigurations/0/metadataKey' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/{change}/textSearchConfigurations/{index}/metadataKey' failed to satisfy constraint: Member must have length between 1 and 63, inclusive",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified index could not be found",
    },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "An index metadata configuration update is already in progress",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  deleteIndex: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified index could not be found",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  putVectors: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "The specified index could not be found",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectors/0/key' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value with length {length} at '/vectors/0/key' failed to satisfy constraint: Member must have length between 1 and 1024, inclusive",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "Request must not contain duplicate keys",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/vectors/0/data' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': vector must have length {expected}, but has length {actual}",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': cosine distance does not support vectors with zero norm",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata values must be strings, numbers, booleans, or arrays",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata array values must be strings or numbers",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Empty arrays are not allowed in metadata",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata keys must have between 1 and 63 characters",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata object must have at most 50 keys",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata value is invalid: exceeds 2048 byte string limit",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Metadata object must have at most 102400 bytes",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Invalid record for key '{key}': Filterable metadata must have at most 40960 bytes",
    },
    { kind: "refused", code: "KmsDisabledException", status: 400 },
    { kind: "invalid input", code: "KmsInvalidKeyUsageException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "not found", code: "KmsNotFoundException", status: 400 },
    { kind: "quota", code: "ServiceQuotaExceededException", status: 402 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  getVectors: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/keys' failed to satisfy constraint: Member must not be null",
    },
    { kind: "refused", code: "KmsDisabledException", status: 400 },
    { kind: "invalid input", code: "KmsInvalidKeyUsageException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "not found", code: "KmsNotFoundException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  listVectors: [
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  queryVectors: [
    { kind: "refused", code: "KmsDisabledException", status: 400 },
    { kind: "invalid input", code: "KmsInvalidKeyUsageException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "not found", code: "KmsNotFoundException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
  deleteVectors: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected. Value at '/keys' failed to satisfy constraint: Member must not be null",
    },
    { kind: "refused", code: "KmsDisabledException", status: 400 },
    { kind: "invalid input", code: "KmsInvalidKeyUsageException", status: 400 },
    { kind: "refused", code: "KmsInvalidStateException", status: 400 },
    { kind: "not found", code: "KmsNotFoundException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "InternalServerException", status: 500 },
    { kind: "retry", code: "RequestTimeoutException", status: 408 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "ServiceUnavailableException", status: 503 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `putVectorBucketPolicy`. */
export type PutVectorBucketPolicyInput = (
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string }
) & { policy: string };

/** What the method `putVectorBucketPolicy` returns. */
export type PutVectorBucketPolicyOutput = {};

/** The input of the method `getVectorBucketPolicy`. */
export type GetVectorBucketPolicyInput =
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string };

/** What the method `getVectorBucketPolicy` returns. */
export type GetVectorBucketPolicyOutput = { policy: string };

/** The input of the method `deleteVectorBucketPolicy`. */
export type DeleteVectorBucketPolicyInput =
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string };

/** What the method `deleteVectorBucketPolicy` returns. */
export type DeleteVectorBucketPolicyOutput = {};

/** The input of the method `createVectorBucket`. */
export type CreateVectorBucketInput = {
  vectorBucketName: string;
  encryptionConfiguration?:
    | { sseType?: "AES256"; kmsKeyArn?: never }
    | { sseType: "aws:kms"; kmsKeyArn: string };
  tags?: Record<string, string>;
};

/** What the method `createVectorBucket` returns. */
export type CreateVectorBucketOutput = { vectorBucketArn: string };

/** The input of the method `getVectorBucket`. */
export type GetVectorBucketInput =
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string };

/** What the method `getVectorBucket` returns. */
export type GetVectorBucketOutput = {
  vectorBucket: {
    vectorBucketName: string;
    vectorBucketArn: string;
    creationTime: Date;
    encryptionConfiguration:
      { sseType: "AES256" } | { sseType: "aws:kms"; kmsKeyArn: string };
    defaultIndexMode: vectorBucket.VectorBucketDefaultIndexMode;
  };
};

/** The input of the method `listVectorBuckets`. */
export type ListVectorBucketsInput = {
  maxResults?: number;
  nextToken?: string;
  prefix?: string;
};

/** What the method `listVectorBuckets` returns. */
export type ListVectorBucketsOutput = {
  vectorBuckets: Array<{
    vectorBucketName: string;
    vectorBucketArn: string;
    creationTime: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `putVectorBucketDefaultIndexMode`. */
export type PutVectorBucketDefaultIndexModeInput = (
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string }
) & { defaultIndexMode: vectorBucket.VectorBucketDefaultIndexMode };

/** What the method `putVectorBucketDefaultIndexMode` returns. */
export type PutVectorBucketDefaultIndexModeOutput = {};

/** The input of the method `getVectorBucketLogging`. */
export type GetVectorBucketLoggingInput =
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string };

/** What the method `getVectorBucketLogging` returns. */
export type GetVectorBucketLoggingOutput = {
  vectorBucketLoggingStatus: {
    loggingEnabled?: {
      targetBucket: string;
      targetPrefix: string;
      targetObjectKeyFormat: {
        partitionedPrefix: {
          partitionDateSource: vectorBucket.VectorBucketLoggingStatusLoggingEnabledTargetObjectKeyFormatPartitionedPrefixPartitionDateSource;
        };
      };
    };
  };
};

/** The input of the method `putVectorBucketLogging`. */
export type PutVectorBucketLoggingInput = (
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string }
) & {
  vectorBucketLoggingStatus: {
    loggingEnabled?: {
      targetBucket: string;
      targetPrefix: string;
      targetObjectKeyFormat: {
        partitionedPrefix: {
          partitionDateSource: vectorBucket.VectorBucketLoggingStatusLoggingEnabledTargetObjectKeyFormatPartitionedPrefixPartitionDateSource;
        };
      };
    };
  };
};

/** What the method `putVectorBucketLogging` returns. */
export type PutVectorBucketLoggingOutput = {};

/** The input of the method `listTagsForResource`. */
export type ListTagsForResourceInput = { resourceArn: string };

/** What the method `listTagsForResource` returns. */
export type ListTagsForResourceOutput = { tags: Record<string, string> };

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

/** The input of the method `deleteVectorBucket`. */
export type DeleteVectorBucketInput =
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string };

/** What the method `deleteVectorBucket` returns. */
export type DeleteVectorBucketOutput = {};

/** The input of the method `createIndex`. */
export type CreateIndexInput = (
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string }
) & {
  indexName: string;
  dataType: index.IndexDataType;
  dimension: number;
  distanceMetric: index.IndexDistanceMetric;
  metadataConfiguration?: {
    nonFilterableMetadataKeys?: Array<string>;
    textSearchConfigurations?: Array<{
      metadataKey: string;
      language?: index.IndexMetadataConfigurationTextSearchConfigurationsLanguage;
    }>;
  };
  encryptionConfiguration?:
    | { sseType?: "AES256"; kmsKeyArn?: never }
    | { sseType: "aws:kms"; kmsKeyArn: string };
  tags?: Record<string, string>;
};

/** What the method `createIndex` returns. */
export type CreateIndexOutput = { indexArn: string };

/** The input of the method `getIndex`. */
export type GetIndexInput =
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string };

/** What the method `getIndex` returns. */
export type GetIndexOutput = {
  index: {
    vectorBucketName: string;
    indexName: string;
    indexArn: string;
    creationTime: Date;
    dataType: index.IndexDataType;
    dimension: number;
    distanceMetric: index.IndexDistanceMetric;
    indexMode: index.IndexMode;
    encryptionConfiguration:
      { sseType: "AES256" } | { sseType: "aws:kms"; kmsKeyArn: string };
    metadataConfiguration?: {
      nonFilterableMetadataKeys: Array<string>;
      textSearchConfigurations: Array<{
        metadataKey: string;
        language?: index.IndexMetadataConfigurationTextSearchConfigurationsLanguage;
        status: index.IndexMetadataConfigurationTextSearchConfigurationsStatus;
      }>;
    };
  };
};

/** The input of the method `listIndexes`. */
export type ListIndexesInput = (
  | { vectorBucketName: string; vectorBucketArn?: never }
  | { vectorBucketName?: never; vectorBucketArn: string }
) & { maxResults?: number; nextToken?: string; prefix?: string };

/** What the method `listIndexes` returns. */
export type ListIndexesOutput = {
  indexes: Array<{
    vectorBucketName: string;
    indexName: string;
    indexArn: string;
    creationTime: Date;
  }>;
  nextToken?: string;
};

/** The input of the method `updateIndexMode`. */
export type UpdateIndexModeInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) & { indexMode: index.IndexMode };

/** What the method `updateIndexMode` returns. */
export type UpdateIndexModeOutput = {};

/** The input of the method `updateMetadataConfiguration`. */
export type UpdateMetadataConfigurationInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) &
  (
    | {
        add: {
          textSearchConfigurations: Array<{
            metadataKey: string;
            language?: index.IndexMetadataConfigurationTextSearchConfigurationsLanguage;
          }>;
        };
        delete?: never;
      }
    | {
        add?: never;
        delete: { textSearchConfigurations: Array<{ metadataKey: string }> };
      }
  );

/** What the method `updateMetadataConfiguration` returns. */
export type UpdateMetadataConfigurationOutput = { indexArn: string };

/** The input of the method `deleteIndex`. */
export type DeleteIndexInput =
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string };

/** What the method `deleteIndex` returns. */
export type DeleteIndexOutput = {};

/** The input of the method `putVectors`. */
export type PutVectorsInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) & {
  vectors: Array<{
    key: string;
    data: { float32: Array<number> };
    metadata?: Record<string, AwsDocument>;
  }>;
};

/** What the method `putVectors` returns. */
export type PutVectorsOutput = {};

/** The input of the method `getVectors`. */
export type GetVectorsInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) & { keys: Array<string>; returnData?: boolean; returnMetadata?: boolean };

/** What the method `getVectors` returns. */
export type GetVectorsOutput = {
  vectors: Array<{
    key: string;
    data?: { float32: Array<number> };
    metadata?: Record<string, AwsDocument>;
  }>;
};

/** The input of the method `listVectors`. */
export type ListVectorsInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) & {
  maxResults?: number;
  nextToken?: string;
  segmentCount?: number;
  segmentIndex?: number;
  returnData?: boolean;
  returnMetadata?: boolean;
};

/** What the method `listVectors` returns. */
export type ListVectorsOutput = {
  vectors: Array<{
    key: string;
    data?: { float32: Array<number> };
    metadata?: Record<string, AwsDocument>;
  }>;
  nextToken?: string;
};

/** The input of the method `queryVectors`. */
export type QueryVectorsInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) &
  (
    | {
        topK: number;
        queryVector: { float32: Array<number> };
        queryTexts?: Array<{ text: string; metadataKey: string }>;
        filter?: Record<string, AwsDocument>;
        queryMode?: "CLASSIC" | "ENHANCED";
        returnMetadata?: boolean;
        returnDistance?: boolean;
        returnScores?: boolean;
        nextToken?: string;
      }
    | {
        topK: number;
        queryVector?: { float32: Array<number> };
        queryTexts: Array<{ text: string; metadataKey: string }>;
        filter?: Record<string, AwsDocument>;
        queryMode?: "CLASSIC" | "ENHANCED";
        returnMetadata?: boolean;
        returnDistance?: boolean;
        returnScores?: boolean;
        nextToken?: string;
      }
  );

/** What the method `queryVectors` returns. */
export type QueryVectorsOutput = {
  vectors: Array<{
    key: string;
    metadata?: Record<string, AwsDocument>;
    distance?: number;
    scores?: {
      fused?: number;
      vectorDistance?: number;
      bm25Scores?: Array<{ metadataKey: string; score: number }>;
    };
  }>;
  distanceMetric: "euclidean" | "cosine";
  nextToken?: string;
};

/** The input of the method `deleteVectors`. */
export type DeleteVectorsInput = (
  | { indexArn: string; vectorBucketName?: never; indexName?: never }
  | { indexArn?: never; vectorBucketName: string; indexName: string }
) & { keys: Array<string> };

/** What the method `deleteVectors` returns. */
export type DeleteVectorsOutput = {};

/**
 * Builds the `resourceArn` of the S3 Vectors vector bucket,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:s3vectors:{region}:{account}:bucket/{vectorBucketName}`.
 */
export function vectorBucketArn(values: {
  region: string;
  account: string;
  vectorBucketName: string;
}): string {
  return `arn:aws:s3vectors:${values.region}:${values.account}:bucket/${values.vectorBucketName}`;
}

/**
 * Builds the `resourceArn` of the S3 Vectors vector index,
 * which ListTagsForResource, TagResource and UntagResource take:
 * `arn:aws:s3vectors:{region}:{account}:bucket/{vectorBucketName}/index/{indexName}`.
 */
export function indexArn(values: {
  region: string;
  account: string;
  vectorBucketName: string;
  indexName: string;
}): string {
  return `arn:aws:s3vectors:${values.region}:${values.account}:bucket/${values.vectorBucketName}/index/${values.indexName}`;
}

const method = serviceMethod("s3vectors");

/**
 * A client of AWS S3 Vectors, such as `new S3Vectors({ region })`. It sends each
 * call with the AWS SDK v3's `S3VectorsClient`. A method returns the SDK's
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
export class S3Vectors extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new S3VectorsClient(sdkOptions(options)), options);
  }

  /** `PutVectorBucketPolicy` */
  readonly putVectorBucketPolicy = method<
    PutVectorBucketPolicyInput,
    PutVectorBucketPolicyOutput,
    Errors<"putVectorBucketPolicy">
  >(
    this,
    "PutVectorBucketPolicy",
    errors.putVectorBucketPolicy,
    (input) => new PutVectorBucketPolicyCommand(input),
  );

  /** `GetVectorBucketPolicy` */
  readonly getVectorBucketPolicy = method<
    GetVectorBucketPolicyInput,
    GetVectorBucketPolicyOutput,
    Errors<"getVectorBucketPolicy">
  >(
    this,
    "GetVectorBucketPolicy",
    errors.getVectorBucketPolicy,
    (input) => new GetVectorBucketPolicyCommand(input),
  );

  /** `DeleteVectorBucketPolicy` */
  readonly deleteVectorBucketPolicy = method<
    DeleteVectorBucketPolicyInput,
    DeleteVectorBucketPolicyOutput,
    Errors<"deleteVectorBucketPolicy">
  >(
    this,
    "DeleteVectorBucketPolicy",
    errors.deleteVectorBucketPolicy,
    (input) => new DeleteVectorBucketPolicyCommand(input),
  );

  /** `CreateVectorBucket` */
  readonly createVectorBucket = method<
    CreateVectorBucketInput,
    CreateVectorBucketOutput,
    Errors<"createVectorBucket">
  >(
    this,
    "CreateVectorBucket",
    errors.createVectorBucket,
    (input) => new CreateVectorBucketCommand(input),
  );

  /** `GetVectorBucket` */
  readonly getVectorBucket = method<
    GetVectorBucketInput,
    GetVectorBucketOutput,
    Errors<"getVectorBucket">
  >(
    this,
    "GetVectorBucket",
    errors.getVectorBucket,
    (input) => new GetVectorBucketCommand(input),
  );

  /** `ListVectorBuckets` */
  readonly listVectorBuckets = method<
    ListVectorBucketsInput,
    ListVectorBucketsOutput,
    Errors<"listVectorBuckets">
  >(
    this,
    "ListVectorBuckets",
    errors.listVectorBuckets,
    (input) => new ListVectorBucketsCommand(input),
  );

  /** `PutVectorBucketDefaultIndexMode` */
  readonly putVectorBucketDefaultIndexMode = method<
    PutVectorBucketDefaultIndexModeInput,
    PutVectorBucketDefaultIndexModeOutput,
    Errors<"putVectorBucketDefaultIndexMode">
  >(
    this,
    "PutVectorBucketDefaultIndexMode",
    errors.putVectorBucketDefaultIndexMode,
    (input) => new PutVectorBucketDefaultIndexModeCommand(input),
  );

  /** `GetVectorBucketLogging` */
  readonly getVectorBucketLogging = method<
    GetVectorBucketLoggingInput,
    GetVectorBucketLoggingOutput,
    Errors<"getVectorBucketLogging">
  >(
    this,
    "GetVectorBucketLogging",
    errors.getVectorBucketLogging,
    (input) => new GetVectorBucketLoggingCommand(input),
  );

  /** `PutVectorBucketLogging` */
  readonly putVectorBucketLogging = method<
    PutVectorBucketLoggingInput,
    PutVectorBucketLoggingOutput,
    Errors<"putVectorBucketLogging">
  >(
    this,
    "PutVectorBucketLogging",
    errors.putVectorBucketLogging,
    (input) => new PutVectorBucketLoggingCommand(input),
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

  /** `DeleteVectorBucket` */
  readonly deleteVectorBucket = method<
    DeleteVectorBucketInput,
    DeleteVectorBucketOutput,
    Errors<"deleteVectorBucket">
  >(
    this,
    "DeleteVectorBucket",
    errors.deleteVectorBucket,
    (input) => new DeleteVectorBucketCommand(input),
  );

  /** `CreateIndex` */
  readonly createIndex = method<
    CreateIndexInput,
    CreateIndexOutput,
    Errors<"createIndex">
  >(
    this,
    "CreateIndex",
    errors.createIndex,
    (input) => new CreateIndexCommand(input),
  );

  /** `GetIndex` */
  readonly getIndex = method<GetIndexInput, GetIndexOutput, Errors<"getIndex">>(
    this,
    "GetIndex",
    errors.getIndex,
    (input) => new GetIndexCommand(input),
  );

  /** `ListIndexes` */
  readonly listIndexes = method<
    ListIndexesInput,
    ListIndexesOutput,
    Errors<"listIndexes">
  >(
    this,
    "ListIndexes",
    errors.listIndexes,
    (input) => new ListIndexesCommand(input),
  );

  /** `UpdateIndexMode` */
  readonly updateIndexMode = method<
    UpdateIndexModeInput,
    UpdateIndexModeOutput,
    Errors<"updateIndexMode">
  >(
    this,
    "UpdateIndexMode",
    errors.updateIndexMode,
    (input) => new UpdateIndexModeCommand(input),
  );

  /** `UpdateMetadataConfiguration` */
  readonly updateMetadataConfiguration = method<
    UpdateMetadataConfigurationInput,
    UpdateMetadataConfigurationOutput,
    Errors<"updateMetadataConfiguration">
  >(
    this,
    "UpdateMetadataConfiguration",
    errors.updateMetadataConfiguration,
    (input) => new UpdateMetadataConfigurationCommand(input),
  );

  /** `DeleteIndex` */
  readonly deleteIndex = method<
    DeleteIndexInput,
    DeleteIndexOutput,
    Errors<"deleteIndex">
  >(
    this,
    "DeleteIndex",
    errors.deleteIndex,
    (input) => new DeleteIndexCommand(input),
  );

  /** `PutVectors` */
  readonly putVectors = method<
    PutVectorsInput,
    PutVectorsOutput,
    Errors<"putVectors">
  >(
    this,
    "PutVectors",
    errors.putVectors,
    (input) => new PutVectorsCommand(input),
  );

  /** `GetVectors` */
  readonly getVectors = method<
    GetVectorsInput,
    GetVectorsOutput,
    Errors<"getVectors">
  >(
    this,
    "GetVectors",
    errors.getVectors,
    (input) => new GetVectorsCommand(input),
  );

  /** `ListVectors` */
  readonly listVectors = method<
    ListVectorsInput,
    ListVectorsOutput,
    Errors<"listVectors">
  >(
    this,
    "ListVectors",
    errors.listVectors,
    (input) => new ListVectorsCommand(input),
  );

  /** `QueryVectors` */
  readonly queryVectors = method<
    QueryVectorsInput,
    QueryVectorsOutput,
    Errors<"queryVectors">
  >(
    this,
    "QueryVectors",
    errors.queryVectors,
    (input) => new QueryVectorsCommand(input),
  );

  /** `DeleteVectors` */
  readonly deleteVectors = method<
    DeleteVectorsInput,
    DeleteVectorsOutput,
    Errors<"deleteVectors">
  >(
    this,
    "DeleteVectors",
    errors.deleteVectors,
    (input) => new DeleteVectorsCommand(input),
  );
}
