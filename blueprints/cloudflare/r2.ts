// Generated from the blueprints of cloudflare/r2 by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import {
  clientMethod,
  type HttpCallMetadata,
  tagged,
} from "@notation/blueprints-core/internal";
import {
  call,
  CloudflareError,
  CloudflareNetworkError,
  type CallRequest,
} from "./transport.ts";
import type {
  BucketJurisdiction,
  BucketLocation,
  BucketStorageClass,
  BucketCorsRulesAllowedMethods,
  BucketLifecycleRulesDeleteObjectsTransitionConditionType,
  BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType,
  BucketLifecycleRulesStorageClassTransitionsConditionType,
  BucketLifecycleRulesStorageClassTransitionsStorageClass,
  BucketLockRulesConditionType,
  BucketSippySourceProvider,
  BucketSippyDestinationProvider,
} from "./r2/bucket.ts";
import type {
  CustomDomainJurisdiction,
  CustomDomainMinTLS,
  CustomDomainStatusSsl,
  CustomDomainStatusOwnership,
} from "./r2/custom-domain.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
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
  createCustomDomain: [
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10051",
      status: 400,
      message: "The specified zone id is not valid.",
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10057",
      status: 400,
      message:
        "The zone for this domain was not found or has not finished being added to Cloudflare. Finish adding the zone, then try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10074",
      status: 400,
      message: "Domain format is invalid.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  getCustomDomain: [
    {
      kind: "not found",
      code: "10053",
      status: 404,
      message: "Domain not found.",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  listCustomDomains: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  updateCustomDomain: [
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
  deleteCustomDomain: [
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
      callMayHaveApplied: false,
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
  ],
} as const satisfies Record<string, readonly BlueprintError[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

type CreateBucketInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  name: string;
  locationHint?: BucketLocation;
  storageClass?: BucketStorageClass;
};

type CreateBucketOutput = {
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

type PutBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  "cf-r2-storage-class"?: BucketStorageClass;
};

type PutBucketOutput = {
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

type GetBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetBucketOutput = {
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

type UpdateBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  "cf-r2-storage-class": BucketStorageClass;
};

type UpdateBucketOutput = {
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

type DeleteBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type DeleteBucketOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type ListBucketsInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  name_contains?: string;
  per_page?: number;
  order?: string;
  cursor?: string;
};

type ListBucketsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { buckets: Array<{ name: string; creation_date: string }> };
  result_info: { cursor?: string; per_page?: number; total_count: number };
};

type PutBucketCorsInput = {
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

type PutBucketCorsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type GetBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetBucketCorsOutput = {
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

type DeleteBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type DeleteBucketCorsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type PutBucketLifecycleInput = {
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

type PutBucketLifecycleOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type GetBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetBucketLifecycleOutput = {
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

type PutBucketLockInput = {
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

type PutBucketLockOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { rules: Array<Record<string, unknown>> };
};

type GetBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetBucketLockOutput = {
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

type DeleteBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type DeleteBucketLockOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type PutManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  enabled: boolean;
};

type PutManagedDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

type GetManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetManagedDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

type PutLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
  enabled: boolean;
};

type PutLocalUploadsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: Record<string, unknown>;
};

type GetLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetLocalUploadsOutput = { success: boolean; result: { enabled: boolean } };

type PutSippyInput = {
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

type PutSippyOutput = {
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

type GetSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type GetSippyOutput = {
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

type DeleteSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: BucketJurisdiction;
};

type DeleteSippyOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { enabled: boolean };
};

type CreateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
  zoneId: string;
  enabled: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
};

type CreateCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

type GetCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
};

type GetCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    zoneName: string;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
    status: {
      ssl: CustomDomainStatusSsl;
      ownership: CustomDomainStatusOwnership;
    };
  };
};

type ListCustomDomainsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
};

type ListCustomDomainsOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domains: Array<{
      domain: string;
      enabled: boolean;
      zoneId: string;
      zoneName: string;
      minTLS?: CustomDomainMinTLS;
      ciphers?: Array<string>;
      status: {
        ssl: CustomDomainStatusSsl;
        ownership: CustomDomainStatusOwnership;
      };
    }>;
  };
};

type UpdateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
  enabled?: boolean;
  minTLS?: CustomDomainMinTLS;
  ciphers?: Array<string>;
};

type UpdateCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: {
    domain: string;
    enabled: boolean;
    minTLS?: CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

type DeleteCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: CustomDomainJurisdiction;
  domain: string;
};

type DeleteCustomDomainOutput = {
  success: boolean;
  errors: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
  result: { domain: string };
};

/** The options of one call. `signal` stops it, as it stops fetch. */
type CallOptions = { signal?: AbortSignal };

// The details of a failed call. An error that came before the request was
// sent, such as a missing token, has the call's path with its names.
function metadata(name: string, error: unknown): HttpCallMetadata {
  const space = name.indexOf(" ");
  const sent =
    error instanceof CloudflareError || error instanceof CloudflareNetworkError;
  const answered = error instanceof CloudflareError;
  return {
    provider: "Cloudflare",
    service: "r2",
    call: name,
    method: name.slice(0, space),
    path: sent ? error.path : name.slice(space + 1),
    ...(answered && { status: error.status }),
    ...(answered && error.code !== undefined && { code: error.code }),
  };
}

/**
 * A client of Cloudflare R2. Each method makes one call, as the transport's
 * `call` does, and throws what `call` throws. A thrown error is tagged with
 * the call's blueprint error, which `matchError` reads, and the details of
 * the call, which `errorMetadata` reads.
 */
export class R2 {
  readonly #token: string | (() => string) | undefined;
  readonly #baseUrl: string | undefined;
  readonly #timeoutMs: number | undefined;

  /**
   * @param options.token The API token, or a function that gives it before
   * each call. `CLOUDFLARE_API_TOKEN` from the environment by default.
   * @param options.baseUrl The API's URL. Cloudflare's API by default.
   * @param options.timeoutMs How long one request may take, as the
   * transport's `timeoutMs` says.
   */
  constructor(
    options: {
      token?: string | (() => string);
      baseUrl?: string;
      timeoutMs?: number;
    } = {},
  ) {
    this.#token = options.token;
    this.#baseUrl = options.baseUrl;
    this.#timeoutMs = options.timeoutMs;
  }

  #method<Input, Output, E extends BlueprintError>(
    name: string,
    errors: readonly BlueprintError[],
    request: (input: Input) => CallRequest,
  ) {
    const id = `cloudflare/r2 ${name}`;
    return clientMethod<Input, Output, E, CallOptions>(id, (input, options) =>
      tagged(
        id,
        errors,
        (error) => metadata(name, error),
        () => {
          const token = this.#token;
          return call<Output>(name, request(input), {
            token: typeof token === "function" ? token() : token,
            baseUrl: this.#baseUrl,
            timeoutMs: this.#timeoutMs,
            signal: options?.signal,
          });
        },
      ),
    );
  }

  /** `POST /accounts/{account_id}/r2/buckets` */
  readonly createBucket = this.#method<
    CreateBucketInput,
    CreateBucketOutput,
    Errors<"createBucket">
  >("POST /accounts/{account_id}/r2/buckets", errors.createBucket, (input) => ({
    path: { account_id: input.account_id },
    header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    body: {
      name: input.name,
      locationHint: input.locationHint,
      storageClass: input.storageClass,
    },
  }));

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly putBucket = this.#method<
    PutBucketInput,
    PutBucketOutput,
    Errors<"putBucket">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.putBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: {
        "cf-r2-jurisdiction": input["cf-r2-jurisdiction"],
        "cf-r2-storage-class": input["cf-r2-storage-class"],
      },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly getBucket = this.#method<
    GetBucketInput,
    GetBucketOutput,
    Errors<"getBucket">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.getBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PATCH /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly updateBucket = this.#method<
    UpdateBucketInput,
    UpdateBucketOutput,
    Errors<"updateBucket">
  >(
    "PATCH /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.updateBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: {
        "cf-r2-jurisdiction": input["cf-r2-jurisdiction"],
        "cf-r2-storage-class": input["cf-r2-storage-class"],
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly deleteBucket = this.#method<
    DeleteBucketInput,
    DeleteBucketOutput,
    Errors<"deleteBucket">
  >(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.deleteBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets` */
  readonly listBuckets = this.#method<
    ListBucketsInput,
    ListBucketsOutput,
    Errors<"listBuckets">
  >("GET /accounts/{account_id}/r2/buckets", errors.listBuckets, (input) => ({
    path: { account_id: input.account_id },
    query: {
      name_contains: input.name_contains,
      per_page: input.per_page,
      order: input.order,
      cursor: input.cursor,
    },
    header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
  }));

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly putBucketCors = this.#method<
    PutBucketCorsInput,
    PutBucketCorsOutput,
    Errors<"putBucketCors">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.putBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly getBucketCors = this.#method<
    GetBucketCorsInput,
    GetBucketCorsOutput,
    Errors<"getBucketCors">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.getBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly deleteBucketCors = this.#method<
    DeleteBucketCorsInput,
    DeleteBucketCorsOutput,
    Errors<"deleteBucketCors">
  >(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.deleteBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
  readonly putBucketLifecycle = this.#method<
    PutBucketLifecycleInput,
    PutBucketLifecycleOutput,
    Errors<"putBucketLifecycle">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    errors.putBucketLifecycle,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
  readonly getBucketLifecycle = this.#method<
    GetBucketLifecycleInput,
    GetBucketLifecycleOutput,
    Errors<"getBucketLifecycle">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    errors.getBucketLifecycle,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly putBucketLock = this.#method<
    PutBucketLockInput,
    PutBucketLockOutput,
    Errors<"putBucketLock">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.putBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly getBucketLock = this.#method<
    GetBucketLockInput,
    GetBucketLockOutput,
    Errors<"getBucketLock">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.getBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly deleteBucketLock = this.#method<
    DeleteBucketLockInput,
    DeleteBucketLockOutput,
    Errors<"deleteBucketLock">
  >(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.deleteBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
  readonly putManagedDomain = this.#method<
    PutManagedDomainInput,
    PutManagedDomainOutput,
    Errors<"putManagedDomain">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    errors.putManagedDomain,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
  readonly getManagedDomain = this.#method<
    GetManagedDomainInput,
    GetManagedDomainOutput,
    Errors<"getManagedDomain">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    errors.getManagedDomain,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
  readonly putLocalUploads = this.#method<
    PutLocalUploadsInput,
    PutLocalUploadsOutput,
    Errors<"putLocalUploads">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    errors.putLocalUploads,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
  readonly getLocalUploads = this.#method<
    GetLocalUploadsInput,
    GetLocalUploadsOutput,
    Errors<"getLocalUploads">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    errors.getLocalUploads,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly putSippy = this.#method<
    PutSippyInput,
    PutSippyOutput,
    Errors<"putSippy">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.putSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { source: input.source, destination: input.destination },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly getSippy = this.#method<
    GetSippyInput,
    GetSippyOutput,
    Errors<"getSippy">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.getSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly deleteSippy = this.#method<
    DeleteSippyInput,
    DeleteSippyOutput,
    Errors<"deleteSippy">
  >(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.deleteSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom` */
  readonly createCustomDomain = this.#method<
    CreateCustomDomainInput,
    CreateCustomDomainOutput,
    Errors<"createCustomDomain">
  >(
    "POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    errors.createCustomDomain,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        domain: input.domain,
        zoneId: input.zoneId,
        enabled: input.enabled,
        minTLS: input.minTLS,
        ciphers: input.ciphers,
      },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
  readonly getCustomDomain = this.#method<
    GetCustomDomainInput,
    GetCustomDomainOutput,
    Errors<"getCustomDomain">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    errors.getCustomDomain,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom` */
  readonly listCustomDomains = this.#method<
    ListCustomDomainsInput,
    ListCustomDomainsOutput,
    Errors<"listCustomDomains">
  >(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    errors.listCustomDomains,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
  readonly updateCustomDomain = this.#method<
    UpdateCustomDomainInput,
    UpdateCustomDomainOutput,
    Errors<"updateCustomDomain">
  >(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    errors.updateCustomDomain,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        enabled: input.enabled,
        minTLS: input.minTLS,
        ciphers: input.ciphers,
      },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
  readonly deleteCustomDomain = this.#method<
    DeleteCustomDomainInput,
    DeleteCustomDomainOutput,
    Errors<"deleteCustomDomain">
  >(
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    errors.deleteCustomDomain,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        domain: input.domain,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );
}
