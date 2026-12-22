// Generated from the blueprints of aws/cloudfront-keyvaluestore by `pok generate`. Do not edit.

import "@aws-sdk/signature-v4a";
import {
  CloudFrontKeyValueStoreClient,
  DescribeKeyValueStoreCommand,
  GetKeyCommand,
  ListKeysCommand,
  PutKeyCommand,
  DeleteKeyCommand,
  UpdateKeysCommand,
} from "@aws-sdk/client-cloudfront-keyvaluestore";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";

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
  describeKeyValueStore: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "No such Key-Value-Store exists",
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
  getKey: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "No such Key exists",
    },
    { kind: "unknown", code: "InvalidSignatureException", status: 403 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
  listKeys: [
    { kind: "invalid input", code: "ValidationException", status: 400 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
  putKey: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "No such Key-Value-Store exists",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of a key in a key value pair",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'value' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of the value in a key value pair",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of an individual key value store",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message:
        "Limit exceeded: Maximum key values pairs that you can update in a single API request",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Pre-Condition failed during update of Key-Value-Store",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
  deleteKey: [
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of an individual key value store",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message:
        "Limit exceeded: Maximum key values pairs that you can update in a single API request",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Pre-Condition failed during update of Key-Value-Store",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      callMayHaveApplied: false,
    },
    { kind: "invalid input", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
  updateKeys: [
    {
      kind: "not found",
      code: "ResourceNotFoundException",
      status: 404,
      message: "No such Key-Value-Store exists",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'puts.{n}.member.key' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of a key in a key value pair",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '' at 'puts.{n}.member.key' failed to satisfy constraint: Member must have length greater than or equal to 1",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value '' at 'deletes.{n}.member.key' failed to satisfy constraint: Member must have length greater than or equal to 1",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Validation error during update keys. Payload contains multiple updates for the same key.",
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value at 'puts.{n}.member.value' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of the value in a key value pair",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "1 validation error detected: Value null at 'ifMatch' failed to satisfy constraint: Member must not be null",
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message: "Limit exceeded: Maximum size of an individual key value store",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      message:
        "Limit exceeded: Maximum key values pairs that you can update in a single API request",
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "ValidationException",
      status: 400,
      message: "Pre-Condition failed during update of Key-Value-Store",
      callMayHaveApplied: false,
    },
    { kind: "invalid input", code: "ValidationException", status: 400 },
    {
      kind: "quota",
      code: "ServiceQuotaExceededException",
      status: 402,
      callMayHaveApplied: false,
    },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "not found", code: "ResourceNotFoundException", status: 404 },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: "Key-Value-Store was not in expected state",
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal Server Error occured",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `describeKeyValueStore`. */
export type DescribeKeyValueStoreInput = { KvsARN: string };

/** What the method `describeKeyValueStore` returns. */
export type DescribeKeyValueStoreOutput = {
  KvsARN: string;
  ETag: string;
  ItemCount: number;
  TotalSizeInBytes: number;
  Created: Date;
  LastModified: Date;
  Status: string;
  FailureReason?: string;
};

/** The input of the method `getKey`. */
export type GetKeyInput = { KvsARN: string; Key: string };

/** What the method `getKey` returns. */
export type GetKeyOutput = {
  Key: string;
  Value: string;
  ItemCount: number;
  TotalSizeInBytes: number;
};

/** The input of the method `listKeys`. */
export type ListKeysInput = {
  KvsARN: string;
  NextToken?: string;
  MaxResults?: number;
};

/** What the method `listKeys` returns. */
export type ListKeysOutput = {
  Items: Array<{ Key: string; Value: string }>;
  NextToken?: string;
};

/** The input of the method `putKey`. */
export type PutKeyInput = {
  KvsARN: string;
  Key: string;
  Value: string;
  IfMatch: string;
};

/** What the method `putKey` returns. */
export type PutKeyOutput = {
  ETag: string;
  ItemCount: number;
  TotalSizeInBytes: number;
};

/** The input of the method `deleteKey`. */
export type DeleteKeyInput = { KvsARN: string; Key: string; IfMatch: string };

/** What the method `deleteKey` returns. */
export type DeleteKeyOutput = {
  ETag: string;
  ItemCount: number;
  TotalSizeInBytes: number;
};

/** The input of the method `updateKeys`. */
export type UpdateKeysInput =
  | {
      KvsARN: string;
      IfMatch: string;
      Puts: Array<{ Key: string; Value: string }>;
      Deletes?: Array<{ Key: string }>;
    }
  | {
      KvsARN: string;
      IfMatch: string;
      Puts?: Array<{ Key: string; Value: string }>;
      Deletes: Array<{ Key: string }>;
    };

/** What the method `updateKeys` returns. */
export type UpdateKeysOutput = {
  ETag: string;
  ItemCount: number;
  TotalSizeInBytes: number;
};

const method = serviceMethod("cloudfront-keyvaluestore");

/**
 * A client of AWS CloudFront KeyValueStore, such as `new CloudFrontKeyValueStore({ region })`. It sends each
 * call with the AWS SDK v3's `CloudFrontKeyValueStoreClient`. A method returns the SDK's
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
export class CloudFrontKeyValueStore extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new CloudFrontKeyValueStoreClient(sdkOptions(options)), options);
  }

  /** `DescribeKeyValueStore` */
  readonly describeKeyValueStore = method<
    DescribeKeyValueStoreInput,
    DescribeKeyValueStoreOutput,
    Errors<"describeKeyValueStore">
  >(
    this,
    "DescribeKeyValueStore",
    errors.describeKeyValueStore,
    (input) => new DescribeKeyValueStoreCommand(input),
  );

  /** `GetKey` */
  readonly getKey = method<GetKeyInput, GetKeyOutput, Errors<"getKey">>(
    this,
    "GetKey",
    errors.getKey,
    (input) => new GetKeyCommand(input),
  );

  /** `ListKeys` */
  readonly listKeys = method<ListKeysInput, ListKeysOutput, Errors<"listKeys">>(
    this,
    "ListKeys",
    errors.listKeys,
    (input) => new ListKeysCommand(input),
  );

  /** `PutKey` */
  readonly putKey = method<PutKeyInput, PutKeyOutput, Errors<"putKey">>(
    this,
    "PutKey",
    errors.putKey,
    (input) => new PutKeyCommand(input),
  );

  /** `DeleteKey` */
  readonly deleteKey = method<
    DeleteKeyInput,
    DeleteKeyOutput,
    Errors<"deleteKey">
  >(
    this,
    "DeleteKey",
    errors.deleteKey,
    (input) => new DeleteKeyCommand(input),
  );

  /** `UpdateKeys` */
  readonly updateKeys = method<
    UpdateKeysInput,
    UpdateKeysOutput,
    Errors<"updateKeys">
  >(
    this,
    "UpdateKeys",
    errors.updateKeys,
    (input) => new UpdateKeysCommand(input),
  );
}
