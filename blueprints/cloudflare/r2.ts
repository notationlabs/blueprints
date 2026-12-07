// Generated from the blueprints of cloudflare/r2 by `pok generate`. Do not edit.

import type { BlueprintError } from "@notation/blueprints-core";
import { CloudflareClient, serviceMethod } from "./client.ts";
import type * as bucket from "./r2/bucket.ts";
import type * as customDomain from "./r2/custom-domain.ts";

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

/** The input of the method `createBucket`. */
export type CreateBucketInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  name: string;
  locationHint?: bucket.BucketLocation;
  storageClass?: bucket.BucketStorageClass;
};

/** What the method `createBucket` returns. */
export type CreateBucketOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    name: string;
    creation_date: string;
    location: bucket.BucketLocation;
    storage_class: bucket.BucketStorageClass;
    jurisdiction: bucket.BucketJurisdiction;
  };
};

/** The input of the method `putBucket`. */
export type PutBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  "cf-r2-storage-class"?: bucket.BucketStorageClass;
};

/** What the method `putBucket` returns. */
export type PutBucketOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    name: string;
    creation_date: string;
    location: bucket.BucketLocation;
    storage_class: bucket.BucketStorageClass;
    jurisdiction: bucket.BucketJurisdiction;
  };
};

/** The input of the method `getBucket`. */
export type GetBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getBucket` returns. */
export type GetBucketOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    name: string;
    creation_date: string;
    location: bucket.BucketLocation;
    storage_class: bucket.BucketStorageClass;
    jurisdiction: bucket.BucketJurisdiction;
  };
};

/** The input of the method `updateBucket`. */
export type UpdateBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  "cf-r2-storage-class": bucket.BucketStorageClass;
};

/** What the method `updateBucket` returns. */
export type UpdateBucketOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    name: string;
    creation_date: string;
    location: bucket.BucketLocation;
    storage_class: bucket.BucketStorageClass;
    jurisdiction: bucket.BucketJurisdiction;
  };
};

/** The input of the method `deleteBucket`. */
export type DeleteBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `deleteBucket` returns. */
export type DeleteBucketOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `listBuckets`. */
export type ListBucketsInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  name_contains?: string;
  per_page?: number;
  order?: string;
  cursor?: string;
};

/** What the method `listBuckets` returns. */
export type ListBucketsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { buckets: Array<{ name: string; creation_date: string }> };
  result_info: { cursor?: string; per_page?: number; total_count: number };
};

/** The input of the method `putBucketCors`. */
export type PutBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  rules: Array<{
    id?: string;
    allowed: {
      origins: Array<string>;
      methods: Array<bucket.BucketCorsRulesAllowedMethods>;
      headers?: Array<string>;
    };
    exposeHeaders?: Array<string>;
    maxAgeSeconds?: number;
  }>;
};

/** What the method `putBucketCors` returns. */
export type PutBucketCorsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `getBucketCors`. */
export type GetBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getBucketCors` returns. */
export type GetBucketCorsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    rules?: Array<{
      id?: string;
      allowed: {
        origins: Array<string>;
        methods: Array<bucket.BucketCorsRulesAllowedMethods>;
        headers?: Array<string>;
      };
      exposeHeaders?: Array<string>;
      maxAgeSeconds?: number;
    }>;
  };
};

/** The input of the method `deleteBucketCors`. */
export type DeleteBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `deleteBucketCors` returns. */
export type DeleteBucketCorsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `putBucketLifecycle`. */
export type PutBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    conditions: { prefix?: string };
    deleteObjectsTransition?: {
      condition: {
        type: bucket.BucketLifecycleRulesDeleteObjectsTransitionConditionType;
        maxAge?: number;
        date?: string;
      };
    };
    abortMultipartUploadsTransition?: {
      condition: {
        type: bucket.BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType;
        maxAge: number;
      };
    };
    storageClassTransitions?: Array<{
      condition: {
        type: bucket.BucketLifecycleRulesStorageClassTransitionsConditionType;
        maxAge?: number;
        date?: string;
      };
      storageClass: bucket.BucketLifecycleRulesStorageClassTransitionsStorageClass;
    }>;
  }>;
};

/** What the method `putBucketLifecycle` returns. */
export type PutBucketLifecycleOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `getBucketLifecycle`. */
export type GetBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getBucketLifecycle` returns. */
export type GetBucketLifecycleOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    rules: Array<{
      id: string;
      enabled: boolean;
      conditions: { prefix?: string };
      deleteObjectsTransition?: {
        condition: {
          type: bucket.BucketLifecycleRulesDeleteObjectsTransitionConditionType;
          maxAge?: number;
          date?: string;
        };
      };
      abortMultipartUploadsTransition?: {
        condition: {
          type: bucket.BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType;
          maxAge: number;
        };
      };
      storageClassTransitions?: Array<{
        condition: {
          type: bucket.BucketLifecycleRulesStorageClassTransitionsConditionType;
          maxAge?: number;
          date?: string;
        };
        storageClass: bucket.BucketLifecycleRulesStorageClassTransitionsStorageClass;
      }>;
    }>;
  };
};

/** The input of the method `putBucketLock`. */
export type PutBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    prefix?: string;
    condition: {
      type: bucket.BucketLockRulesConditionType;
      maxAgeSeconds?: number;
      date?: string;
    };
  }>;
};

/** What the method `putBucketLock` returns. */
export type PutBucketLockOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { rules: Array<Record<string, unknown>> };
};

/** The input of the method `getBucketLock`. */
export type GetBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getBucketLock` returns. */
export type GetBucketLockOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    rules: Array<{
      id: string;
      enabled: boolean;
      prefix?: string;
      condition: {
        type: bucket.BucketLockRulesConditionType;
        maxAgeSeconds?: number;
        date?: string;
      };
    }>;
  };
};

/** The input of the method `deleteBucketLock`. */
export type DeleteBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `deleteBucketLock` returns. */
export type DeleteBucketLockOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `putManagedDomain`. */
export type PutManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  enabled: boolean;
};

/** What the method `putManagedDomain` returns. */
export type PutManagedDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

/** The input of the method `getManagedDomain`. */
export type GetManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getManagedDomain` returns. */
export type GetManagedDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { enabled: boolean; domain: string; bucketId: string };
};

/** The input of the method `putLocalUploads`. */
export type PutLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  enabled: boolean;
};

/** What the method `putLocalUploads` returns. */
export type PutLocalUploadsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: Record<string, unknown>;
};

/** The input of the method `getLocalUploads`. */
export type GetLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getLocalUploads` returns. */
export type GetLocalUploadsOutput = {
  success: boolean;
  result: { enabled: boolean };
};

/** The input of the method `putSippy`. */
export type PutSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  source: {
    provider: bucket.BucketSippySourceProvider;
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
    provider: bucket.BucketSippyDestinationProvider;
    accessKeyId: string;
    secretAccessKey: string;
  };
};

/** What the method `putSippy` returns. */
export type PutSippyOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    enabled: boolean;
    source?: {
      provider: bucket.BucketSippySourceProvider;
      bucket?: string;
      region?: string;
      bucketUrl?: string;
      container?: string;
    };
    destination?: {
      provider: bucket.BucketSippyDestinationProvider;
      account: string;
      bucket: string;
      accessKeyId: string;
    };
  };
};

/** The input of the method `getSippy`. */
export type GetSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getSippy` returns. */
export type GetSippyOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    enabled: boolean;
    source?: {
      provider: bucket.BucketSippySourceProvider;
      bucket?: string;
      region?: string;
      bucketUrl?: string;
      container?: string;
    };
    destination?: {
      provider: bucket.BucketSippyDestinationProvider;
      account: string;
      bucket: string;
      accessKeyId: string;
    };
  };
};

/** The input of the method `deleteSippy`. */
export type DeleteSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `deleteSippy` returns. */
export type DeleteSippyOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { enabled: boolean };
};

/** The input of the method `createCustomDomain`. */
export type CreateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
  domain: string;
  zoneId: string;
  enabled: boolean;
  minTLS?: customDomain.CustomDomainMinTLS;
  ciphers?: Array<string>;
};

/** What the method `createCustomDomain` returns. */
export type CreateCustomDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    minTLS?: customDomain.CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

/** The input of the method `getCustomDomain`. */
export type GetCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
  domain: string;
};

/** What the method `getCustomDomain` returns. */
export type GetCustomDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    domain: string;
    enabled: boolean;
    zoneId: string;
    zoneName: string;
    minTLS?: customDomain.CustomDomainMinTLS;
    ciphers?: Array<string>;
    status: {
      ssl: customDomain.CustomDomainStatusSsl;
      ownership: customDomain.CustomDomainStatusOwnership;
    };
  };
};

/** The input of the method `listCustomDomains`. */
export type ListCustomDomainsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
};

/** What the method `listCustomDomains` returns. */
export type ListCustomDomainsOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    domains: Array<{
      domain: string;
      enabled: boolean;
      zoneId: string;
      zoneName: string;
      minTLS?: customDomain.CustomDomainMinTLS;
      ciphers?: Array<string>;
      status: {
        ssl: customDomain.CustomDomainStatusSsl;
        ownership: customDomain.CustomDomainStatusOwnership;
      };
    }>;
  };
};

/** The input of the method `updateCustomDomain`. */
export type UpdateCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
  domain: string;
  enabled?: boolean;
  minTLS?: customDomain.CustomDomainMinTLS;
  ciphers?: Array<string>;
};

/** What the method `updateCustomDomain` returns. */
export type UpdateCustomDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: {
    domain: string;
    enabled: boolean;
    minTLS?: customDomain.CustomDomainMinTLS;
    ciphers?: Array<string>;
  };
};

/** The input of the method `deleteCustomDomain`. */
export type DeleteCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
  domain: string;
};

/** What the method `deleteCustomDomain` returns. */
export type DeleteCustomDomainOutput = {
  success: boolean;
  errors: Array<{ code: number; message: string }>;
  messages: Array<{ code: number; message: string }>;
  result: { domain: string };
};

const method = serviceMethod("r2");

/**
 * A client of Cloudflare R2. Each method makes one call, as `call` from the
 * package's `transport` module does. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws the
 * signal's reason as it is, and one whose token function throws throws that
 * function's error as it is.
 */
export class R2 extends CloudflareClient {
  /** `POST /accounts/{account_id}/r2/buckets` */
  readonly createBucket = method<
    CreateBucketInput,
    CreateBucketOutput,
    Errors<"createBucket">
  >(
    this,
    "POST /accounts/{account_id}/r2/buckets",
    errors.createBucket,
    (input) => ({
      path: { account_id: input.account_id },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: {
        name: input.name,
        locationHint: input.locationHint,
        storageClass: input.storageClass,
      },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly putBucket = method<
    PutBucketInput,
    PutBucketOutput,
    Errors<"putBucket">
  >(
    this,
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
  readonly getBucket = method<
    GetBucketInput,
    GetBucketOutput,
    Errors<"getBucket">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.getBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PATCH /accounts/{account_id}/r2/buckets/{bucket_name}` */
  readonly updateBucket = method<
    UpdateBucketInput,
    UpdateBucketOutput,
    Errors<"updateBucket">
  >(
    this,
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
  readonly deleteBucket = method<
    DeleteBucketInput,
    DeleteBucketOutput,
    Errors<"deleteBucket">
  >(
    this,
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}",
    errors.deleteBucket,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets` */
  readonly listBuckets = method<
    ListBucketsInput,
    ListBucketsOutput,
    Errors<"listBuckets">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets",
    errors.listBuckets,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        name_contains: input.name_contains,
        per_page: input.per_page,
        order: input.order,
        cursor: input.cursor,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly putBucketCors = method<
    PutBucketCorsInput,
    PutBucketCorsOutput,
    Errors<"putBucketCors">
  >(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.putBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly getBucketCors = method<
    GetBucketCorsInput,
    GetBucketCorsOutput,
    Errors<"getBucketCors">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.getBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors` */
  readonly deleteBucketCors = method<
    DeleteBucketCorsInput,
    DeleteBucketCorsOutput,
    Errors<"deleteBucketCors">
  >(
    this,
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/cors",
    errors.deleteBucketCors,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
  readonly putBucketLifecycle = method<
    PutBucketLifecycleInput,
    PutBucketLifecycleOutput,
    Errors<"putBucketLifecycle">
  >(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    errors.putBucketLifecycle,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle` */
  readonly getBucketLifecycle = method<
    GetBucketLifecycleInput,
    GetBucketLifecycleOutput,
    Errors<"getBucketLifecycle">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lifecycle",
    errors.getBucketLifecycle,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly putBucketLock = method<
    PutBucketLockInput,
    PutBucketLockOutput,
    Errors<"putBucketLock">
  >(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.putBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly getBucketLock = method<
    GetBucketLockInput,
    GetBucketLockOutput,
    Errors<"getBucketLock">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.getBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock` */
  readonly deleteBucketLock = method<
    DeleteBucketLockInput,
    DeleteBucketLockOutput,
    Errors<"deleteBucketLock">
  >(
    this,
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/lock",
    errors.deleteBucketLock,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
  readonly putManagedDomain = method<
    PutManagedDomainInput,
    PutManagedDomainOutput,
    Errors<"putManagedDomain">
  >(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    errors.putManagedDomain,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed` */
  readonly getManagedDomain = method<
    GetManagedDomainInput,
    GetManagedDomainOutput,
    Errors<"getManagedDomain">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/managed",
    errors.getManagedDomain,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
  readonly putLocalUploads = method<
    PutLocalUploadsInput,
    PutLocalUploadsOutput,
    Errors<"putLocalUploads">
  >(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    errors.putLocalUploads,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { enabled: input.enabled },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads` */
  readonly getLocalUploads = method<
    GetLocalUploadsInput,
    GetLocalUploadsOutput,
    Errors<"getLocalUploads">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/local-uploads",
    errors.getLocalUploads,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly putSippy = method<PutSippyInput, PutSippyOutput, Errors<"putSippy">>(
    this,
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.putSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { source: input.source, destination: input.destination },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly getSippy = method<GetSippyInput, GetSippyOutput, Errors<"getSippy">>(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.getSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy` */
  readonly deleteSippy = method<
    DeleteSippyInput,
    DeleteSippyOutput,
    Errors<"deleteSippy">
  >(
    this,
    "DELETE /accounts/{account_id}/r2/buckets/{bucket_name}/sippy",
    errors.deleteSippy,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `POST /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom` */
  readonly createCustomDomain = method<
    CreateCustomDomainInput,
    CreateCustomDomainOutput,
    Errors<"createCustomDomain">
  >(
    this,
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
  readonly getCustomDomain = method<
    GetCustomDomainInput,
    GetCustomDomainOutput,
    Errors<"getCustomDomain">
  >(
    this,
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
  readonly listCustomDomains = method<
    ListCustomDomainsInput,
    ListCustomDomainsOutput,
    Errors<"listCustomDomains">
  >(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    errors.listCustomDomains,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}` */
  readonly updateCustomDomain = method<
    UpdateCustomDomainInput,
    UpdateCustomDomainOutput,
    Errors<"updateCustomDomain">
  >(
    this,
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
  readonly deleteCustomDomain = method<
    DeleteCustomDomainInput,
    DeleteCustomDomainOutput,
    Errors<"deleteCustomDomain">
  >(
    this,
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
