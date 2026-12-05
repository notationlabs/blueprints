// Generated from bucket.json by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import { call, type CallOptions } from "../transport.ts";

/** The values of `jurisdiction`. */
export type BucketJurisdiction = "default" | "eu" | "us" | "fedramp";

/** The values of `location`. */
export type BucketLocation =
  "APAC" | "EEUR" | "ENAM" | "WEUR" | "WNAM" | "OC" | "auto";

/** The values of `storage_class`. */
export type BucketStorageClass = "Standard" | "InfrequentAccess";

/** The values of `cors.rules[].allowed.methods`. */
export type BucketCorsRulesAllowedMethods =
  "GET" | "PUT" | "POST" | "DELETE" | "HEAD";

/** The values of `lifecycle.rules[].deleteObjectsTransition.condition.type`. */
export type BucketLifecycleRulesDeleteObjectsTransitionConditionType =
  "Age" | "Date";

/** The values of `lifecycle.rules[].abortMultipartUploadsTransition.condition.type`. */
export type BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType =
  "Age";

/** The values of `lifecycle.rules[].storageClassTransitions[].condition.type`. */
export type BucketLifecycleRulesStorageClassTransitionsConditionType =
  "Age" | "Date";

/** The values of `lifecycle.rules[].storageClassTransitions[].storageClass`. */
export type BucketLifecycleRulesStorageClassTransitionsStorageClass =
  "InfrequentAccess";

/** The values of `lock.rules[].condition.type`. */
export type BucketLockRulesConditionType = "Age" | "Date" | "Indefinite";

/** The values of `sippy.source.provider`. */
export type BucketSippySourceProvider = "aws" | "gcs" | "s3" | "azure";

/** The values of `sippy.destination.provider`. */
export type BucketSippyDestinationProvider = "r2";

/** The R2 bucket, with the fields of all of its calls. */
export type Bucket = {
  account_id: string;
  name: string;
  jurisdiction: BucketJurisdiction;
  location?: BucketLocation;
  storage_class?: BucketStorageClass;
  creation_date?: string;
  cors?: {
    rules?: Array<{
      id?: string;
      allowed?: {
        origins?: Array<string>;
        methods?: Array<BucketCorsRulesAllowedMethods>;
        headers?: Array<string>;
      };
      exposeHeaders?: Array<string>;
      maxAgeSeconds?: number;
    }>;
  };
  lifecycle?: {
    rules?: Array<{
      id?: string;
      enabled?: boolean;
      conditions?: { prefix?: string };
      deleteObjectsTransition?: {
        condition?: {
          type?: BucketLifecycleRulesDeleteObjectsTransitionConditionType;
          maxAge?: number;
          date?: string;
        };
      };
      abortMultipartUploadsTransition?: {
        condition?: {
          type?: BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType;
          maxAge?: number;
        };
      };
      storageClassTransitions?: Array<{
        condition?: {
          type?: BucketLifecycleRulesStorageClassTransitionsConditionType;
          maxAge?: number;
          date?: string;
        };
        storageClass?: BucketLifecycleRulesStorageClassTransitionsStorageClass;
      }>;
    }>;
  };
  lock?: {
    rules?: Array<{
      id?: string;
      enabled?: boolean;
      prefix?: string;
      condition?: {
        type?: BucketLockRulesConditionType;
        maxAgeSeconds?: number;
        date?: string;
      };
    }>;
  };
  managedDomain?: { enabled?: boolean; domain?: string; bucketId?: string };
  localUploads?: { enabled?: boolean };
  sippy?: {
    enabled?: boolean;
    source?: {
      provider?: BucketSippySourceProvider;
      bucket?: string;
      region?: string;
      bucketUrl?: string;
      container?: string;
      accountName?: string;
      accessKeyId?: string;
      secretAccessKey?: string;
      clientEmail?: string;
      privateKey?: string;
      accountKey?: string;
      sasToken?: string;
    };
    destination?: {
      provider?: BucketSippyDestinationProvider;
      accessKeyId?: string;
      secretAccessKey?: string;
      account?: string;
      bucket?: string;
    };
  };
};

/** The errors that the blueprint lists for each call. Look one up with `match`. */
export const errors = {
  createBucket: [
    {
      kind: "permission",
      code: "10003",
      status: 403,
      message: "Access Denied",
    },
    {
      kind: "already exists",
      code: "10004",
      status: 409,
      message: "The bucket you tried to create already exists, and you own it.",
      callMayHaveApplied: false,
    },
    {
      kind: "retry",
      code: "10073",
      status: 409,
      message:
        "Bucket was deleted at {deleted_at}; same-name recreation is blocked until {blocked_until}",
    },
    {
      kind: "invalid input",
      code: "10005",
      status: 400,
      message: "The specified bucket name is not valid.",
    },
    {
      kind: "invalid input",
      code: "10044",
      status: 400,
      message:
        "The region name '{location_hint}' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto",
    },
    { kind: "quota", code: "10009", status: 400 },
    {
      kind: "invalid input",
      status: 400,
      message: "BadRequest: invalid jurisdiction",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putBucket: [
    {
      kind: "already exists",
      code: "10004",
      status: 409,
      message: "The bucket you tried to create already exists, and you own it.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10005",
      status: 400,
      message: "The specified bucket name is not valid.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getBucket: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  updateBucket: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10062",
      status: 400,
      message: "The storage class specified is not valid.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  deleteBucket: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "refused",
      code: "10008",
      status: 409,
      message:
        "The bucket you tried to delete ({bucket_name}) is not empty (account {account_id}).",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  listBuckets: [
    {
      kind: "invalid input",
      code: "10023",
      status: 400,
      message: "Continuation token is not valid.",
    },
    { kind: "invalid input", code: "10029", status: 400, message: "{reason}" },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putBucketCors: [
    {
      kind: "invalid input",
      code: "10029",
      status: 400,
      message:
        "CORS rules contain an unrecognized field. Each rule accepts id, allowed.origins, allowed.methods, allowed.headers, exposeHeaders and maxAgeSeconds.",
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 400,
      message:
        "The XML you provided was not well formed or did not validate against our published schema.",
    },
    { kind: "invalid input", code: "10029", status: 400, message: "{reason}" },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message: 'AllowedOrigin "{origin}" can not have more than one wildcard.',
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getBucketCors: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "refused",
      code: "10059",
      status: 404,
      message: "The CORS configuration does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  deleteBucketCors: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putBucketLifecycle: [
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message:
        "Invalid Lifecycle Configuration: Each rule must have a transition specified.",
    },
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message: "Invalid Lifecycle Configuration: Rule IDs must be unique.",
    },
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message:
        "Invalid Bucket Lifecycle Rule Configuration: Rule IDs must not be empty.",
    },
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message:
        "Invalid Lifecycle Configuration: Rule IDs must be at most 255 characters.",
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message: "Invalid Lifecycle Configuration: {reason}",
    },
    {
      kind: "quota",
      code: "10061",
      status: 400,
      message:
        "Invalid Lifecycle Configuration: Cannot have more than 1000 rules.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getBucketLifecycle: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putBucketLock: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "quota",
      code: "10068",
      status: 400,
      message:
        "The maximum number of bucket lock rules has been exceeded for this bucket.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getBucketLock: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  deleteBucketLock: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putManagedDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getManagedDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putLocalUploads: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "refused",
      code: "10080",
      status: 403,
      message: "Local uploads is not available for this jurisdiction.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getLocalUploads: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  putSippy: [
    {
      kind: "invalid input",
      code: "10063",
      status: 400,
      message: "Invalid upstream credentials",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10063",
      status: 400,
      message: "Invalid R2 credentials",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10063",
      status: 400,
      message: "Invalid {target} credentials",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  getSippy: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
  deleteSippy: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "permission",
      code: "10000",
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
  ],
} as const satisfies Record<string, readonly BlueprintError[]>;

export type CreateBucketInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  name: string;
  locationHint?: BucketLocation;
  storageClass?: BucketStorageClass;
};

export type CreateBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    name: string;
    creation_date: string;
    location: BucketLocation;
    storage_class: BucketStorageClass;
    jurisdiction: BucketJurisdiction;
  };
};

/** `POST /accounts/{account_id}/r2/buckets` */
export function createBucket(input: CreateBucketInput, options?: CallOptions) {
  return call<CreateBucketOutput>(
    "POST /accounts/{account_id}/r2/buckets",
    {
      path: { account_id: input.account_id },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        name: input.name,
        locationHint: input.locationHint,
        storageClass: input.storageClass,
      },
    },
    options,
  );
}

export type PutBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  "cf-r2-storage-class"?: BucketStorageClass;
};

export type PutBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    name: string;
    creation_date: string;
    location: BucketLocation;
    storage_class: BucketStorageClass;
    jurisdiction: BucketJurisdiction;
  };
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}` */
export function putBucket(input: PutBucketInput, options?: CallOptions) {
  return call<PutBucketOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: {
        "cf-r2-jurisdiction": input["cf-r2-jurisdiction"],
        "cf-r2-storage-class": input["cf-r2-storage-class"],
      },
    },
    options,
  );
}

export type GetBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    name: string;
    creation_date: string;
    location: BucketLocation;
    storage_class: BucketStorageClass;
    jurisdiction: BucketJurisdiction;
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}` */
export function getBucket(input: GetBucketInput, options?: CallOptions) {
  return call<GetBucketOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type UpdateBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  "cf-r2-storage-class": BucketStorageClass;
};

export type UpdateBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    name: string;
    creation_date: string;
    location: BucketLocation;
    storage_class: BucketStorageClass;
    jurisdiction: BucketJurisdiction;
  };
};

/** `PATCH /accounts/{account_id}/r2/buckets/{bucket_name}` */
export function updateBucket(input: UpdateBucketInput, options?: CallOptions) {
  return call<UpdateBucketOutput>(
    "PATCH /accounts/{account_id}/r2/buckets/{bucket_name}",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: {
        "cf-r2-jurisdiction": input["cf-r2-jurisdiction"],
        "cf-r2-storage-class": input["cf-r2-storage-class"],
      },
    },
    options,
  );
}

export type DeleteBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type DeleteBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}` */
export function deleteBucket(input: DeleteBucketInput, options?: CallOptions) {
  return call<DeleteBucketOutput>(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type ListBucketsInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  name_contains?: string;
  per_page?: number;
  order?: string;
  cursor?: string;
};

export type ListBucketsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { buckets: Array<{ name: string; creation_date: string }> };
  result_info: { cursor?: string; per_page?: number; total_count: number };
};

/** `GET /accounts/{account_id}/r2/buckets` */
export function listBuckets(input: ListBucketsInput, options?: CallOptions) {
  return call<ListBucketsOutput>(
    "GET /accounts/{account_id}/r2/buckets",
    {
      path: { account_id: input.account_id },
      query: {
        name_contains: input.name_contains,
        per_page: input.per_page,
        order: input.order,
        cursor: input.cursor,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  rules: Array<{
    id?: string;
    allowed: {
      origins: Array<string>;
      methods: Array<BucketCorsRulesAllowedMethods>;
      headers?: Array<string>;
    };
    exposeHeaders?: Array<string>;
    maxAgeSeconds?: number;
  }>;
};

export type PutBucketCorsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
export function putBucketCors(
  input: PutBucketCorsInput,
  options?: CallOptions,
) {
  return call<PutBucketCorsOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    },
    options,
  );
}

export type GetBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetBucketCorsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    rules?: Array<{
      id?: string;
      allowed: {
        origins: Array<string>;
        methods: Array<BucketCorsRulesAllowedMethods>;
        headers?: Array<string>;
      };
      exposeHeaders?: Array<string>;
      maxAgeSeconds?: number;
    }>;
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
export function getBucketCors(
  input: GetBucketCorsInput,
  options?: CallOptions,
) {
  return call<GetBucketCorsOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type DeleteBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type DeleteBucketCorsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
export function deleteBucketCors(
  input: DeleteBucketCorsInput,
  options?: CallOptions,
) {
  return call<DeleteBucketCorsOutput>(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    conditions: { prefix?: string };
    deleteObjectsTransition?: {
      condition: {
        type: BucketLifecycleRulesDeleteObjectsTransitionConditionType;
        maxAge?: number;
        date?: string;
      };
    };
    abortMultipartUploadsTransition?: {
      condition: {
        type: BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType;
        maxAge: number;
      };
    };
    storageClassTransitions?: Array<{
      condition: {
        type: BucketLifecycleRulesStorageClassTransitionsConditionType;
        maxAge?: number;
        date?: string;
      };
      storageClass: BucketLifecycleRulesStorageClassTransitionsStorageClass;
    }>;
  }>;
};

export type PutBucketLifecycleOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
export function putBucketLifecycle(
  input: PutBucketLifecycleInput,
  options?: CallOptions,
) {
  return call<PutBucketLifecycleOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    },
    options,
  );
}

export type GetBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetBucketLifecycleOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    rules: Array<{
      id: string;
      enabled: boolean;
      conditions: { prefix?: string };
      deleteObjectsTransition?: {
        condition: {
          type: BucketLifecycleRulesDeleteObjectsTransitionConditionType;
          maxAge?: number;
          date?: string;
        };
      };
      abortMultipartUploadsTransition?: {
        condition: {
          type: BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType;
          maxAge: number;
        };
      };
      storageClassTransitions?: Array<{
        condition: {
          type: BucketLifecycleRulesStorageClassTransitionsConditionType;
          maxAge?: number;
          date?: string;
        };
        storageClass: BucketLifecycleRulesStorageClassTransitionsStorageClass;
      }>;
    }>;
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
export function getBucketLifecycle(
  input: GetBucketLifecycleInput,
  options?: CallOptions,
) {
  return call<GetBucketLifecycleOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    prefix?: string;
    condition: {
      type: BucketLockRulesConditionType;
      maxAgeSeconds?: number;
      date?: string;
    };
  }>;
};

export type PutBucketLockOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { rules: Array<Record<string, unknown>> };
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
export function putBucketLock(
  input: PutBucketLockInput,
  options?: CallOptions,
) {
  return call<PutBucketLockOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    },
    options,
  );
}

export type GetBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetBucketLockOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    rules: Array<{
      id: string;
      enabled: boolean;
      prefix?: string;
      condition: {
        type: BucketLockRulesConditionType;
        maxAgeSeconds?: number;
        date?: string;
      };
    }>;
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
export function getBucketLock(
  input: GetBucketLockInput,
  options?: CallOptions,
) {
  return call<GetBucketLockOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type DeleteBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type DeleteBucketLockOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
export function deleteBucketLock(
  input: DeleteBucketLockInput,
  options?: CallOptions,
) {
  return call<DeleteBucketLockOutput>(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  enabled: boolean;
};

export type PutManagedDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
export function putManagedDomain(
  input: PutManagedDomainInput,
  options?: CallOptions,
) {
  return call<PutManagedDomainOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    },
    options,
  );
}

export type GetManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetManagedDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
export function getManagedDomain(
  input: GetManagedDomainInput,
  options?: CallOptions,
) {
  return call<GetManagedDomainOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  enabled: boolean;
};

export type PutLocalUploadsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
export function putLocalUploads(
  input: PutLocalUploadsInput,
  options?: CallOptions,
) {
  return call<PutLocalUploadsOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    },
    options,
  );
}

export type GetLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetLocalUploadsOutput = {
  success: boolean;
  result: { enabled: boolean };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
export function getLocalUploads(
  input: GetLocalUploadsInput,
  options?: CallOptions,
) {
  return call<GetLocalUploadsOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type PutSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  source: {
    provider: BucketSippySourceProvider;
    bucket?: string;
    region?: string;
    bucketUrl?: string;
    container?: string;
    accountName?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
    clientEmail?: string;
    privateKey?: string;
    accountKey?: string;
    sasToken?: string;
  };
  destination: {
    provider: BucketSippyDestinationProvider;
    accessKeyId: string;
    secretAccessKey: string;
  };
};

export type PutSippyOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    enabled: boolean;
    source?: {
      provider: BucketSippySourceProvider;
      bucket?: string;
      region?: string;
      bucketUrl?: string;
      container?: string;
    };
    destination?: {
      provider: BucketSippyDestinationProvider;
      account: string;
      bucket: string;
      accessKeyId: string;
    };
  };
};

/** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
export function putSippy(input: PutSippyInput, options?: CallOptions) {
  return call<PutSippyOutput>(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { source: input.source, destination: input.destination },
    },
    options,
  );
}

export type GetSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type GetSippyOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    enabled: boolean;
    source?: {
      provider: BucketSippySourceProvider;
      bucket?: string;
      region?: string;
      bucketUrl?: string;
      container?: string;
    };
    destination?: {
      provider: BucketSippyDestinationProvider;
      account: string;
      bucket: string;
      accessKeyId: string;
    };
  };
};

/** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
export function getSippy(input: GetSippyInput, options?: CallOptions) {
  return call<GetSippyOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}

export type DeleteSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

export type DeleteSippyOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean };
};

/** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
export function deleteSippy(input: DeleteSippyInput, options?: CallOptions) {
  return call<DeleteSippyOutput>(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    {
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    },
    options,
  );
}
