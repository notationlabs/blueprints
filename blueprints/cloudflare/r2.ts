// Generated from the blueprints of cloudflare/r2 by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import { CloudflareClient, method, pagedMethod } from "./client.ts";
import type * as bucket from "./r2/bucket.ts";
import type * as catalogMaintenance from "./r2/catalog-maintenance.ts";
import type * as catalog from "./r2/catalog.ts";
import type * as corsPolicy from "./r2/cors.ts";
import type * as customDomain from "./r2/custom-domain.ts";
import type * as eventNotification from "./r2/event-notification.ts";
import type * as job from "./r2/job.ts";
import type * as lifecycleConfiguration from "./r2/lifecycle.ts";
import type * as localUploadsConfiguration from "./r2/local-uploads.ts";
import type * as bucketLockConfiguration from "./r2/lock.ts";
import type * as managedDomain from "./r2/managed-domain.ts";
import type * as sippy from "./r2/sippy.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  getBucketTags: [
    {
      kind: "invalid input",
      code: "1003",
      status: 400,
      message: "resource_type and resource_id are required",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  putBucketTags: [
    {
      kind: "not found",
      code: "1008",
      status: 404,
      message: "Resource not found",
    },
    {
      kind: "refused",
      code: "1019",
      status: 412,
      message: "ETag mismatch: resource has been modified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1002",
      status: 400,
      message: "Invalid set payload",
    },
    {
      kind: "invalid input",
      code: "444",
      status: 400,
      message: "invalid request",
    },
    {
      kind: "invalid input",
      code: "1011",
      status: 400,
      message: "tag key too long (maximum 256 characters)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1012",
      status: 400,
      message: "tag value too long (maximum 1024 characters)",
    },
    {
      kind: "invalid input",
      code: "1014",
      status: 400,
      message: "Invalid tag key",
    },
    {
      kind: "quota",
      code: "1023",
      status: 400,
      message: "too many tags on resource",
      callMayHaveApplied: false,
    },
    {
      kind: "unknown",
      code: "777",
      status: 500,
      message: "internal service error",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteBucketTags: [
    {
      kind: "refused",
      code: "1019",
      status: 412,
      message: "ETag mismatch: resource has been modified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "1003",
      status: 400,
      message: "resource_type and resource_id are required",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  listTaggedBuckets: [
    {
      kind: "invalid input",
      code: "1010",
      status: 400,
      message: "too many tag filters (maximum 20)",
    },
    {
      kind: "invalid input",
      code: "1013",
      status: 400,
      message: "too many OR values in tag filter (maximum 10)",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  listBuckets: [
    { kind: "invalid input", code: "10029", status: 400 },
    {
      kind: "invalid input",
      code: "10023",
      status: 400,
      message: "Continuation token is not valid.",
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
    },
  ],
  createBucket: [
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
        "Bucket was deleted at {deletedAt}; same-name recreation is blocked until {blockedUntil}",
    },
    {
      kind: "invalid input",
      code: "10005",
      status: 400,
      message: "The specified bucket name is not valid.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "invalid input",
      code: "10044",
      status: 400,
      message:
        "The region name '{locationHint}' is not valid. Must be one of: wnam, enam, weur, eeur, apac, oc, auto",
    },
    {
      kind: "permission",
      code: "10003",
      status: 403,
      message: "Access Denied",
    },
    {
      kind: "invalid input",
      status: 400,
      message: "BadRequest: invalid jurisdiction",
    },
    { kind: "quota", code: "10009", status: 400 },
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
    },
  ],
  getBucket: [
    {
      kind: "invalid input",
      code: "10005",
      status: 400,
      message: "The specified bucket name is not valid.",
    },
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
      kind: "retry",
      code: "10073",
      status: 409,
      message:
        "Bucket was deleted at {deletedAt}; same-name recreation is blocked until {blockedUntil}",
    },
    {
      kind: "invalid input",
      code: "10005",
      status: 400,
      message: "The specified bucket name is not valid.",
    },
    {
      kind: "invalid input",
      code: "10062",
      status: 400,
      message: "The storage class specified is not valid.",
      callMayHaveApplied: false,
    },
    { kind: "quota", code: "10009", status: 400 },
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
      kind: "refused",
      code: "10034",
      status: 409,
      message:
        "The bucket you tried to delete ({bucket_name}) still has a notification configuration (account {account_id}).",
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
    },
  ],
  getCatalogMaintenanceConfig: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    {
      kind: "refused",
      code: "40402",
      status: 404,
      message: "Warehouse inactive",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  updateCatalogMaintenanceConfig: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    {
      kind: "refused",
      code: "40402",
      status: 404,
      message: "Warehouse inactive",
    },
    {
      kind: "refused",
      code: "40011",
      status: 400,
      message: "A credential is not present for the warehouse={name}",
    },
    {
      kind: "invalid input",
      code: "40010",
      status: 400,
      message: "Invalid maintenance configuration: {detail}",
    },
    {
      kind: "invalid input",
      status: 422,
      message:
        "Failed to deserialize the JSON body into the target type: {detail}",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  createCatalogCredential: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    {
      kind: "invalid input",
      code: "30004",
      status: 400,
      message: "The provided credential for warehouse={name} is not valid",
    },
    {
      kind: "invalid input",
      status: 422,
      message:
        "Failed to deserialize the JSON body into the target type: {detail}",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getCatalogCredentialStatus: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    {
      kind: "refused",
      code: "40402",
      status: 404,
      message: "Warehouse inactive",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  listCatalogs: [
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getCatalog: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  enableCatalog: [
    {
      kind: "not found",
      code: "40406",
      status: 404,
      message: "R2 bucket not found: {account_id}/{bucket_name}",
    },
    {
      kind: "invalid input",
      code: "30004",
      status: 400,
      message: "The provided credential for warehouse={name} is not valid",
    },
    {
      kind: "invalid input",
      code: "40018",
      status: 400,
      message: "Invalid request body: {detail}",
    },
    {
      kind: "permission",
      code: "40306",
      status: 403,
      message: "Jurisdiction fedramp is not enabled for this account",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  disableCatalog: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteCatalog: [
    {
      kind: "not found",
      code: "40401",
      status: 404,
      message: "Warehouse not found",
    },
    {
      kind: "refused",
      code: "10409",
      status: 409,
      message: "WarehouseNotEmpty: Warehouse is not empty",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  putBucketCors: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 400,
      message:
        "The XML you provided was not well formed or did not validate against our published schema.",
    },
    {
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
    },
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message: 'AllowedOrigin "{origin}" can not have more than one wildcard.',
    },
    {
      kind: "invalid input",
      code: "10029",
      status: 400,
      message:
        "CORS rules contain an unrecognized field. Each rule accepts id, allowed.origins, allowed.methods, allowed.headers, exposeHeaders and maxAgeSeconds.",
    },
    {
      kind: "quota",
      code: "10034",
      status: 400,
      message:
        "The number of CORS rules should not exceed allowed limit of 100 rules (received {count}).",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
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
      kind: "not found",
      code: "10059",
      status: 404,
      message: "The CORS configuration does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteBucketCors: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  listCustomDomains: [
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
    },
  ],
  createCustomDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "already exists",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
    },
    {
      kind: "already exists",
      code: "10056",
      status: 409,
      message: "DNS record for this domain already exists on zone.",
    },
    {
      kind: "invalid input",
      code: "10051",
      status: 400,
      message: "The specified zone id is not valid.",
    },
    {
      kind: "not found",
      code: "10057",
      status: 400,
      message:
        "The zone for this domain was not found or has not finished being added to Cloudflare. Finish adding the zone, then try again.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: true,
    },
    {
      kind: "invalid input",
      code: "10074",
      status: 400,
      message: "Domain format is invalid.",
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
    },
  ],
  getCustomDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "not found",
      code: "10053",
      status: 404,
      message: "Domain not found.",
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
    },
  ],
  updateCustomDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "not found",
      code: "10053",
      status: 404,
      message: "Domain not found.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "invalid input",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
      callMayHaveApplied: true,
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
    },
  ],
  deleteCustomDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "refused",
      code: "10052",
      status: 409,
      message: "Domain already in use.",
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
    },
  ],
  listEventNotificationRules: [
    {
      kind: "not found",
      code: "10085",
      status: 400,
      message:
        "R2 bucket '{bucket_name}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.",
    },
    {
      kind: "not found",
      code: "11015",
      status: 404,
      message:
        "No event notification config found for bucket '{bucket_name}': no configurations found for bucket.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getEventNotificationRules: [
    {
      kind: "not found",
      code: "10085",
      status: 400,
      message:
        "R2 bucket '{bucket_name}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.",
    },
    {
      kind: "not found",
      code: "11015",
      status: 404,
      message:
        "No event notification config found for bucket '{bucket_name}': no configurations found for bucket.",
    },
    {
      kind: "not found",
      code: "11011",
      status: 404,
      message:
        "Event notification config not found for the bucket '{bucket_name}' and queue '{queue_id}': configuration not found for bucket and queue.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  addEventNotificationRules: [
    {
      kind: "not found",
      code: "10085",
      status: 400,
      message:
        "R2 bucket '{bucket_name}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.",
    },
    {
      kind: "not found",
      code: "11000",
      status: 404,
      message:
        "Queue '{queue_id}' not found. Please verify it exists and try again.",
    },
    {
      kind: "refused",
      code: "11020",
      status: 400,
      message:
        "Event notification R2 rule conflict on bucket '{bucket_name}': The notification configuration is invalid: {detail}",
    },
    {
      kind: "invalid input",
      code: "11014",
      status: 400,
      message:
        "Invalid R2 event notification config for bucket '{bucket_name}': {detail}",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteEventNotificationRules: [
    {
      kind: "not found",
      code: "10085",
      status: 400,
      message:
        "R2 bucket '{bucket_name}' not found. Verify the bucket exists in your account and that the bucket_name in your configuration is correct.",
    },
    {
      kind: "invalid input",
      code: "11021",
      status: 400,
      message: "Invalid R2 event notification delete body.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  listJobs: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "invalid input", code: "10029", status: 400 },
    {
      kind: "invalid input",
      code: "10023",
      status: 400,
      message: "Continuation token is not valid.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  createJob: [
    {
      kind: "invalid input",
      code: "10029",
      status: 400,
      message: 'prefix must end with "/" or be empty',
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    { kind: "invalid input", code: "10029", status: 400 },
    {
      kind: "refused",
      code: "10078",
      status: 400,
      message:
        "Invalid Bucket Job Configuration: A storage class migration job is already active for this bucket",
    },
    {
      kind: "refused",
      code: "10083",
      status: 409,
      message:
        "Remove all event notification rules from bucket ({bucket_name}) before emptying it (account {account_id}).",
    },
    {
      kind: "refused",
      code: "10081",
      status: 409,
      message:
        "Data Catalog is enabled for this bucket. This operation could leave your bucket's Data Catalog in an invalid state.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getJob: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "not found",
      code: "10078",
      status: 400,
      message:
        "Invalid Bucket Job Configuration: Job not found with id '{job_id}'",
    },
    {
      kind: "invalid input",
      code: "10078",
      status: 400,
      message: "Invalid Bucket Job Configuration: Invalid job id '{job_id}'",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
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
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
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
      kind: "unknown",
      code: "10001",
      status: 500,
      message: "We encountered an internal error. Please try again.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getBucketLifecycle: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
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
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "refused",
      code: "10080",
      status: 403,
      message: "Local uploads is not available for this jurisdiction.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getLocalUploads: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  putBucketLock: [
    {
      kind: "invalid input",
      code: "10072",
      status: 400,
      message:
        "Invalid Bucket Lock Rule Configuration: Unable to add bucket lock rule configuration",
    },
    {
      kind: "invalid input",
      code: "10072",
      status: 400,
      message:
        "Invalid Bucket Lock Rule Configuration: Rule IDs must not be empty.",
    },
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    {
      kind: "invalid input",
      code: "10072",
      status: 400,
      message: "Invalid Bucket Lock Rule Configuration: {detail}",
    },
    {
      kind: "quota",
      code: "10068",
      status: 400,
      message:
        "The maximum number of bucket lock rules has been exceeded for this bucket.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getBucketLock: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteBucketLock: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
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
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getManagedDomain: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  getSippy: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  putSippy: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    {
      kind: "invalid input",
      code: "10040",
      status: 400,
      message: "The JSON you provided was not well formed.",
    },
    { kind: "invalid input", code: "10063", status: 400 },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
  deleteSippy: [
    {
      kind: "not found",
      code: "10006",
      status: 404,
      message: "The specified bucket does not exist.",
    },
    { kind: "permission", code: "10000", message: "Authentication error" },
    {
      kind: "permission",
      code: "9106",
      status: 400,
      message: "Missing X-Auth-Key, X-Auth-Email or Authorization headers",
    },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `getBucketTags`. */
export type GetBucketTagsInput = { account_id: string; resource_id: string };

/** What the method `getBucketTags` returns. */
export type GetBucketTagsOutput = {
  id: string;
  name: string;
  tags: Record<string, string>;
  etag: string;
  tags_updated_at?: string;
  type: string;
};

/** The input of the method `putBucketTags`. */
export type PutBucketTagsInput = {
  account_id: string;
  "If-Match"?: string;
  resource_id: string;
  tags?: Record<string, string>;
};

/** What the method `putBucketTags` returns. */
export type PutBucketTagsOutput = {
  id: string;
  name: string;
  tags: Record<string, string>;
  etag: string;
  tags_updated_at?: string;
  type: string;
};

/** The input of the method `deleteBucketTags`. */
export type DeleteBucketTagsInput = {
  account_id: string;
  "If-Match"?: string;
  resource_id: string;
};

/** What the method `deleteBucketTags` returns. */
export type DeleteBucketTagsOutput = unknown;

/** The input of the method `listTaggedBuckets`. */
export type ListTaggedBucketsInput = {
  account_id: string;
  id?: Array<string>;
  name?: string;
  tag?: Array<string>;
  case_insensitive?: boolean;
  include_navigation?: boolean;
  cursor?: string;
};

/** What the method `listTaggedBuckets` returns. */
export type ListTaggedBucketsOutput = {
  result: Array<{
    id: string;
    name: string;
    tags: Record<string, string>;
    etag: string;
    tags_updated_at?: string;
    type: string;
  }>;
  result_info: { count: number; cursor: string | null };
};

/** The input of the method `listBuckets`. */
export type ListBucketsInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  name_contains?: string;
  start_after?: string;
  per_page?: number;
  order?: "name";
  direction?: "asc" | "desc";
  cursor?: string;
};

/** What the method `listBuckets` returns. */
export type ListBucketsOutput = {
  result: { buckets: Array<{ name: string; creation_date: string }> };
  result_info: { total_count: number; cursor?: string; per_page?: number };
};

/** The input of the method `createBucket`. */
export type CreateBucketInput = {
  account_id: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
  name: string;
  locationHint?: bucket.BucketLocationHint;
  storageClass?: bucket.BucketStorageClass;
};

/** What the method `createBucket` returns. */
export type CreateBucketOutput = {
  name: string;
  creation_date: string;
  location: bucket.BucketLocation;
  storage_class: bucket.BucketStorageClass;
  jurisdiction: bucket.BucketJurisdiction;
};

/** The input of the method `getBucket`. */
export type GetBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `getBucket` returns. */
export type GetBucketOutput = {
  name: string;
  creation_date: string;
  location: bucket.BucketLocation;
  storage_class: bucket.BucketStorageClass;
  jurisdiction: bucket.BucketJurisdiction;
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
  name: string;
  creation_date: string;
  location: bucket.BucketLocation;
  storage_class: bucket.BucketStorageClass;
  jurisdiction: bucket.BucketJurisdiction;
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
  name: string;
  creation_date: string;
  location: bucket.BucketLocation;
  storage_class: bucket.BucketStorageClass;
  jurisdiction: bucket.BucketJurisdiction;
};

/** The input of the method `deleteBucket`. */
export type DeleteBucketInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucket.BucketJurisdiction;
};

/** What the method `deleteBucket` returns. */
export type DeleteBucketOutput = Record<string, unknown>;

/** The input of the method `getCatalogMaintenanceConfig`. */
export type GetCatalogMaintenanceConfigInput = {
  account_id: string;
  bucket_name: string;
};

/** What the method `getCatalogMaintenanceConfig` returns. */
export type GetCatalogMaintenanceConfigOutput = {
  maintenance_config: {
    compaction: {
      state: catalogMaintenance.CatalogMaintenanceCompactionState;
      target_size_mb: catalogMaintenance.CatalogMaintenanceCompactionTargetSizeMb;
    };
    snapshot_expiration: {
      state: catalogMaintenance.CatalogMaintenanceSnapshotExpirationState;
      max_snapshot_age: string;
      min_snapshots_to_keep: number;
    };
    interval: string;
  };
  credential_status: catalogMaintenance.CatalogMaintenanceCredentialStatus;
};

/** The input of the method `updateCatalogMaintenanceConfig`. */
export type UpdateCatalogMaintenanceConfigInput = {
  account_id: string;
  bucket_name: string;
  compaction?: {
    state?: catalogMaintenance.CatalogMaintenanceCompactionState;
    target_size_mb?: catalogMaintenance.CatalogMaintenanceCompactionTargetSizeMb;
  };
  snapshot_expiration?: {
    state?: catalogMaintenance.CatalogMaintenanceSnapshotExpirationState;
    max_snapshot_age?: string;
    min_snapshots_to_keep?: number;
  };
};

/** What the method `updateCatalogMaintenanceConfig` returns. */
export type UpdateCatalogMaintenanceConfigOutput = {
  compaction: {
    state: catalogMaintenance.CatalogMaintenanceCompactionState;
    target_size_mb: catalogMaintenance.CatalogMaintenanceCompactionTargetSizeMb;
  };
  snapshot_expiration: {
    state: catalogMaintenance.CatalogMaintenanceSnapshotExpirationState;
    max_snapshot_age: string;
    min_snapshots_to_keep: number;
  };
  interval: string;
};

/** The input of the method `createCatalogCredential`. */
export type CreateCatalogCredentialInput = {
  account_id: string;
  bucket_name: string;
  token: string;
};

/** What the method `createCatalogCredential` returns. */
export type CreateCatalogCredentialOutput = unknown;

/** The input of the method `getCatalogCredentialStatus`. */
export type GetCatalogCredentialStatusInput = {
  account_id: string;
  bucket_name: string;
};

/** What the method `getCatalogCredentialStatus` returns. */
export type GetCatalogCredentialStatusOutput = {
  status: catalogMaintenance.CatalogMaintenanceCredentialProbeStatus;
};

/** The input of the method `listCatalogs`. */
export type ListCatalogsInput = { account_id: string };

/** What the method `listCatalogs` returns. */
export type ListCatalogsOutput = {
  warehouses: Array<{
    bucket: string;
    id: string;
    name: string;
    catalog_uri: string;
    status: catalog.CatalogStatus;
    jurisdiction: catalog.CatalogJurisdiction;
    maintenance_config: {
      interval: string;
      compaction: { state: string; target_size_mb: string };
      snapshot_expiration: {
        state: string;
        min_snapshots_to_keep: number;
        max_snapshot_age: string;
      };
    };
  }>;
};

/** The input of the method `getCatalog`. */
export type GetCatalogInput = { account_id: string; bucket_name: string };

/** What the method `getCatalog` returns. */
export type GetCatalogOutput = {
  bucket: string;
  id: string;
  name: string;
  catalog_uri: string;
  status: catalog.CatalogStatus;
  jurisdiction: catalog.CatalogJurisdiction;
  maintenance_config: {
    interval: string;
    compaction: { state: string; target_size_mb: string };
    snapshot_expiration: {
      state: string;
      min_snapshots_to_keep: number;
      max_snapshot_age: string;
    };
  };
  credential_status: catalog.CatalogCredentialStatus;
};

/** The input of the method `enableCatalog`. */
export type EnableCatalogInput = {
  account_id: string;
  bucket_name: string;
  jurisdiction?: catalog.CatalogJurisdiction;
  credential: { token: string };
};

/** What the method `enableCatalog` returns. */
export type EnableCatalogOutput = {
  id: string;
  name: string;
  catalog_uri: string;
};

/** The input of the method `disableCatalog`. */
export type DisableCatalogInput = { account_id: string; bucket_name: string };

/** What the method `disableCatalog` returns. */
export type DisableCatalogOutput = unknown;

/** The input of the method `deleteCatalog`. */
export type DeleteCatalogInput = {
  account_id: string;
  bucket_name: string;
  force?: boolean;
};

/** What the method `deleteCatalog` returns. */
export type DeleteCatalogOutput = unknown;

/** The input of the method `putBucketCors`. */
export type PutBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: corsPolicy.CorsPolicyJurisdiction;
  rules: Array<{
    id?: string;
    allowed: {
      methods: Array<corsPolicy.CorsPolicyRulesAllowedMethods>;
      origins: Array<string>;
      headers?: Array<string>;
    };
    exposeHeaders?: Array<string>;
    maxAgeSeconds?: number;
  }>;
};

/** What the method `putBucketCors` returns. */
export type PutBucketCorsOutput = Record<string, unknown>;

/** The input of the method `getBucketCors`. */
export type GetBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: corsPolicy.CorsPolicyJurisdiction;
};

/** What the method `getBucketCors` returns. */
export type GetBucketCorsOutput = {
  rules?: Array<{
    id?: string;
    allowed: {
      methods: Array<corsPolicy.CorsPolicyRulesAllowedMethods>;
      origins: Array<string>;
      headers?: Array<string>;
    };
    exposeHeaders?: Array<string>;
    maxAgeSeconds?: number;
  }>;
};

/** The input of the method `deleteBucketCors`. */
export type DeleteBucketCorsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: corsPolicy.CorsPolicyJurisdiction;
};

/** What the method `deleteBucketCors` returns. */
export type DeleteBucketCorsOutput = Record<string, unknown>;

/** The input of the method `listCustomDomains`. */
export type ListCustomDomainsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
};

/** What the method `listCustomDomains` returns. */
export type ListCustomDomainsOutput = {
  domains: Array<{
    domain: string;
    enabled: boolean;
    minTLS?: customDomain.CustomDomainMinTLS;
    ciphers?: Array<string>;
    zoneId: string;
    zoneName: string;
    status: {
      ownership: customDomain.CustomDomainStatusOwnership;
      ssl: customDomain.CustomDomainStatusSsl;
    };
  }>;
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
  domain: string;
  enabled: boolean;
  minTLS?: customDomain.CustomDomainMinTLS;
  ciphers?: Array<string>;
  zoneId: string;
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
  domain: string;
  enabled: boolean;
  minTLS?: customDomain.CustomDomainMinTLS;
  ciphers?: Array<string>;
  zoneId: string;
  zoneName: string;
  status: {
    ownership: customDomain.CustomDomainStatusOwnership;
    ssl: customDomain.CustomDomainStatusSsl;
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
  domain: string;
  enabled: boolean;
  minTLS?: customDomain.CustomDomainMinTLS;
  ciphers?: Array<string>;
};

/** The input of the method `deleteCustomDomain`. */
export type DeleteCustomDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: customDomain.CustomDomainJurisdiction;
  domain: string;
};

/** What the method `deleteCustomDomain` returns. */
export type DeleteCustomDomainOutput = { domain: string };

/** The input of the method `listEventNotificationRules`. */
export type ListEventNotificationRulesInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: eventNotification.EventNotificationJurisdiction;
};

/** What the method `listEventNotificationRules` returns. */
export type ListEventNotificationRulesOutput = {
  bucketName: string;
  queues: Array<{
    queueId: string;
    queueName: string;
    rules: Array<{
      actions: Array<eventNotification.EventNotificationRulesActions>;
      prefix: string;
      suffix: string;
      description?: string;
      ruleId: string;
      createdAt: string;
    }>;
  }>;
};

/** The input of the method `getEventNotificationRules`. */
export type GetEventNotificationRulesInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: eventNotification.EventNotificationJurisdiction;
  queue_id: string;
};

/** What the method `getEventNotificationRules` returns. */
export type GetEventNotificationRulesOutput = {
  queueId: string;
  queueName: string;
  rules: Array<{
    actions: Array<eventNotification.EventNotificationRulesActions>;
    prefix: string;
    suffix: string;
    description?: string;
    ruleId: string;
    createdAt: string;
  }>;
  queue: string;
};

/** The input of the method `addEventNotificationRules`. */
export type AddEventNotificationRulesInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: eventNotification.EventNotificationJurisdiction;
  queue_id: string;
  rules: Array<{
    actions: Array<eventNotification.EventNotificationRulesActions>;
    prefix?: string;
    suffix?: string;
    description?: string;
  }>;
};

/** What the method `addEventNotificationRules` returns. */
export type AddEventNotificationRulesOutput = Record<string, unknown> | null;

/** The input of the method `deleteEventNotificationRules`. */
export type DeleteEventNotificationRulesInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: eventNotification.EventNotificationJurisdiction;
  queue_id: string;
  ruleIds?: Array<string>;
};

/** What the method `deleteEventNotificationRules` returns. */
export type DeleteEventNotificationRulesOutput = Record<string, unknown> | null;

/** The input of the method `listJobs`. */
export type ListJobsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: job.JobJurisdiction;
  jobType?: "prefixDelete" | "storageClassMigration";
  status?: "ENQUEUED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";
  maxKeys?: number;
  continuationToken?: string;
};

/** What the method `listJobs` returns. */
export type ListJobsOutput = {
  jobs: Array<{
    id: string;
    jobType: job.JobType;
    status: job.JobStatus;
    startTime: string;
    endTime: string;
    prefixDelete?: {
      prefix?: string;
      deletedObjects: number;
      isBucketClear: boolean;
    };
    storageClassMigration?: {
      sourceStorageClass?: job.JobSourceStorageClass;
      destinationStorageClass?: job.JobDestinationStorageClass;
      migratedObjects: number;
      migratedBytes: number;
      migratedMetadataBytes: number;
      skippedObjects: number;
      skippedBytes: number;
      failedObjects: number;
      failedBytes: number;
    };
  }>;
  nextContinuationToken?: string;
};

/** The input of the method `createJob`. */
export type CreateJobInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: job.JobJurisdiction;
  "cf-r2-data-catalog-check"?: string;
  jobType: job.JobType;
  prefix?: string;
  sourceStorageClass?: job.JobSourceStorageClass;
  destinationStorageClass?: job.JobDestinationStorageClass;
};

/** What the method `createJob` returns. */
export type CreateJobOutput = {
  id: string;
  jobType: job.JobType;
  status: job.JobStatus;
  startTime: string;
  endTime: string;
  prefixDelete?: {
    prefix?: string;
    deletedObjects: number;
    isBucketClear: boolean;
  };
  storageClassMigration?: {
    sourceStorageClass?: job.JobSourceStorageClass;
    destinationStorageClass?: job.JobDestinationStorageClass;
    migratedObjects: number;
    migratedBytes: number;
    migratedMetadataBytes: number;
    skippedObjects: number;
    skippedBytes: number;
    failedObjects: number;
    failedBytes: number;
  };
};

/** The input of the method `getJob`. */
export type GetJobInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: job.JobJurisdiction;
  job_id: string;
};

/** What the method `getJob` returns. */
export type GetJobOutput = {
  id: string;
  jobType: job.JobType;
  status: job.JobStatus;
  startTime: string;
  endTime: string;
  prefixDelete?: {
    prefix?: string;
    deletedObjects: number;
    isBucketClear: boolean;
  };
  storageClassMigration?: {
    sourceStorageClass?: job.JobSourceStorageClass;
    destinationStorageClass?: job.JobDestinationStorageClass;
    migratedObjects: number;
    migratedBytes: number;
    migratedMetadataBytes: number;
    skippedObjects: number;
    skippedBytes: number;
    failedObjects: number;
    failedBytes: number;
  };
};

/** The input of the method `putBucketLifecycle`. */
export type PutBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: lifecycleConfiguration.LifecycleConfigurationJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    conditions: { prefix?: string };
    deleteObjectsTransition?: {
      condition:
        | { type: "Age"; maxAge: number; date?: string }
        | { type: "Date"; maxAge?: number; date: string };
    };
    abortMultipartUploadsTransition?: {
      condition: {
        type: lifecycleConfiguration.LifecycleConfigurationRulesAbortMultipartUploadsTransitionConditionType;
        maxAge: number;
      };
    };
    storageClassTransitions?: Array<{
      condition:
        | { type: "Age"; maxAge: number; date?: string }
        | { type: "Date"; maxAge?: number; date: string };
      storageClass: lifecycleConfiguration.LifecycleConfigurationRulesStorageClassTransitionsStorageClass;
    }>;
  }>;
};

/** What the method `putBucketLifecycle` returns. */
export type PutBucketLifecycleOutput = Record<string, unknown>;

/** The input of the method `getBucketLifecycle`. */
export type GetBucketLifecycleInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: lifecycleConfiguration.LifecycleConfigurationJurisdiction;
};

/** What the method `getBucketLifecycle` returns. */
export type GetBucketLifecycleOutput = {
  rules: Array<{
    id: string;
    enabled: boolean;
    conditions: { prefix?: string };
    deleteObjectsTransition?: {
      condition:
        | { type: "Age"; maxAge: number; date?: string }
        | { type: "Date"; maxAge?: number; date: string };
    };
    abortMultipartUploadsTransition?: {
      condition: {
        type: lifecycleConfiguration.LifecycleConfigurationRulesAbortMultipartUploadsTransitionConditionType;
        maxAge: number;
      };
    };
    storageClassTransitions?: Array<{
      condition:
        | { type: "Age"; maxAge: number; date?: string }
        | { type: "Date"; maxAge?: number; date: string };
      storageClass: lifecycleConfiguration.LifecycleConfigurationRulesStorageClassTransitionsStorageClass;
    }>;
  }>;
};

/** The input of the method `putLocalUploads`. */
export type PutLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: localUploadsConfiguration.LocalUploadsConfigurationJurisdiction;
  enabled: boolean;
};

/** What the method `putLocalUploads` returns. */
export type PutLocalUploadsOutput = Record<string, unknown>;

/** The input of the method `getLocalUploads`. */
export type GetLocalUploadsInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: localUploadsConfiguration.LocalUploadsConfigurationJurisdiction;
};

/** What the method `getLocalUploads` returns. */
export type GetLocalUploadsOutput = { enabled: boolean };

/** The input of the method `putBucketLock`. */
export type PutBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucketLockConfiguration.BucketLockConfigurationJurisdiction;
  rules: Array<{
    id: string;
    enabled: boolean;
    prefix?: string;
    condition:
      | { type: "Age"; maxAgeSeconds: number; date?: string }
      | { type: "Date"; maxAgeSeconds?: number; date: string }
      | { type: "Indefinite"; maxAgeSeconds?: number; date?: string };
  }>;
};

/** What the method `putBucketLock` returns. */
export type PutBucketLockOutput = {
  rules: Array<{ id: string; enabled: boolean }>;
};

/** The input of the method `getBucketLock`. */
export type GetBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucketLockConfiguration.BucketLockConfigurationJurisdiction;
};

/** What the method `getBucketLock` returns. */
export type GetBucketLockOutput = {
  rules: Array<{
    id: string;
    enabled: boolean;
    prefix?: string;
    condition:
      | { type: "Age"; maxAgeSeconds: number; date?: string }
      | { type: "Date"; maxAgeSeconds?: number; date: string }
      | { type: "Indefinite"; maxAgeSeconds?: number; date?: string };
  }>;
};

/** The input of the method `deleteBucketLock`. */
export type DeleteBucketLockInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: bucketLockConfiguration.BucketLockConfigurationJurisdiction;
};

/** What the method `deleteBucketLock` returns. */
export type DeleteBucketLockOutput = Record<string, unknown>;

/** The input of the method `putManagedDomain`. */
export type PutManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: managedDomain.ManagedDomainJurisdiction;
  enabled: boolean;
};

/** What the method `putManagedDomain` returns. */
export type PutManagedDomainOutput = {
  enabled: boolean;
  domain: string;
  bucketId: string;
};

/** The input of the method `getManagedDomain`. */
export type GetManagedDomainInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: managedDomain.ManagedDomainJurisdiction;
};

/** What the method `getManagedDomain` returns. */
export type GetManagedDomainOutput = {
  enabled: boolean;
  domain: string;
  bucketId: string;
};

/** The input of the method `getSippy`. */
export type GetSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: sippy.SippyJurisdiction;
};

/** What the method `getSippy` returns. */
export type GetSippyOutput = {
  enabled: boolean;
  source?: {
    provider: sippy.SippySourceProvider;
    bucket?: string;
    region?: string;
    bucketUrl?: string;
    container?: string;
  };
  destination?: {
    provider: sippy.SippyDestinationProvider;
    account: string;
    bucket: string;
    accessKeyId: string;
  };
};

/** The input of the method `putSippy`. */
export type PutSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: sippy.SippyJurisdiction;
  source:
    | {
        provider: "aws";
        bucket: string;
        region: string;
        accessKeyId: string;
        secretAccessKey: string;
      }
    | {
        provider: "gcs";
        bucket: string;
        clientEmail: string;
        privateKey: string;
      }
    | {
        provider: "s3";
        bucketUrl: string;
        accessKeyId: string;
        secretAccessKey: string;
      }
    | {
        provider: "azure";
        accountName: string;
        container: string;
        accountKey?: string;
        sasToken?: string;
      };
  destination: {
    provider: sippy.SippyDestinationProvider;
    accessKeyId: string;
    secretAccessKey: string;
  };
};

/** What the method `putSippy` returns. */
export type PutSippyOutput = {
  enabled: boolean;
  source?: {
    provider: sippy.SippySourceProvider;
    bucket?: string;
    region?: string;
    bucketUrl?: string;
    container?: string;
  };
  destination?: {
    provider: sippy.SippyDestinationProvider;
    account: string;
    bucket: string;
    accessKeyId: string;
  };
};

/** The input of the method `deleteSippy`. */
export type DeleteSippyInput = {
  account_id: string;
  bucket_name: string;
  "cf-r2-jurisdiction"?: sippy.SippyJurisdiction;
};

/** What the method `deleteSippy` returns. */
export type DeleteSippyOutput = { enabled: boolean };

/**
 * A client of Cloudflare R2. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class R2 extends CloudflareClient {
  /** `GET /accounts/{account_id}/tags` */
  readonly getBucketTags = method<
    GetBucketTagsInput,
    GetBucketTagsOutput,
    Errors<"getBucketTags">
  >(this, "GET /accounts/{account_id}/tags", errors.getBucketTags, (input) => ({
    path: { account_id: input.account_id },
    query: { resource_id: input.resource_id, resource_type: "r2_bucket" },
  }));

  /** `PUT /accounts/{account_id}/tags` */
  readonly putBucketTags = method<
    PutBucketTagsInput,
    PutBucketTagsOutput,
    Errors<"putBucketTags">
  >(this, "PUT /accounts/{account_id}/tags", errors.putBucketTags, (input) => ({
    path: { account_id: input.account_id },
    header: { "If-Match": input["If-Match"] },
    body: {
      resource_id: input.resource_id,
      tags: input.tags,
      resource_type: "r2_bucket",
    },
  }));

  /** `DELETE /accounts/{account_id}/tags` */
  readonly deleteBucketTags = method<
    DeleteBucketTagsInput,
    DeleteBucketTagsOutput,
    Errors<"deleteBucketTags">
  >(
    this,
    "DELETE /accounts/{account_id}/tags",
    errors.deleteBucketTags,
    (input) => ({
      path: { account_id: input.account_id },
      query: { resource_id: input.resource_id, resource_type: "r2_bucket" },
      header: { "If-Match": input["If-Match"] },
    }),
  );

  /** `GET /accounts/{account_id}/tags/resources` */
  readonly listTaggedBuckets = pagedMethod<
    ListTaggedBucketsInput,
    ListTaggedBucketsOutput,
    Errors<"listTaggedBuckets">
  >(
    this,
    "GET /accounts/{account_id}/tags/resources",
    errors.listTaggedBuckets,
    (input) => ({
      path: { account_id: input.account_id },
      query: {
        id: input.id,
        name: input.name,
        tag: input.tag,
        case_insensitive: input.case_insensitive,
        include_navigation: input.include_navigation,
        cursor: input.cursor,
        type: "r2_bucket",
      },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets` */
  readonly listBuckets = pagedMethod<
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
        start_after: input.start_after,
        per_page: input.per_page,
        order: input.order,
        direction: input.direction,
        cursor: input.cursor,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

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

  /** `GET /accounts/{account_id}/basin-catalog/{bucket_name}/maintenance-configs` */
  readonly getCatalogMaintenanceConfig = method<
    GetCatalogMaintenanceConfigInput,
    GetCatalogMaintenanceConfigOutput,
    Errors<"getCatalogMaintenanceConfig">
  >(
    this,
    "GET /accounts/{account_id}/basin-catalog/{bucket_name}/maintenance-configs",
    errors.getCatalogMaintenanceConfig,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
    }),
  );

  /** `POST /accounts/{account_id}/basin-catalog/{bucket_name}/maintenance-configs` */
  readonly updateCatalogMaintenanceConfig = method<
    UpdateCatalogMaintenanceConfigInput,
    UpdateCatalogMaintenanceConfigOutput,
    Errors<"updateCatalogMaintenanceConfig">
  >(
    this,
    "POST /accounts/{account_id}/basin-catalog/{bucket_name}/maintenance-configs",
    errors.updateCatalogMaintenanceConfig,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      body: {
        compaction: input.compaction,
        snapshot_expiration: input.snapshot_expiration,
      },
    }),
  );

  /** `POST /accounts/{account_id}/basin-catalog/{bucket_name}/credential` */
  readonly createCatalogCredential = method<
    CreateCatalogCredentialInput,
    CreateCatalogCredentialOutput,
    Errors<"createCatalogCredential">
  >(
    this,
    "POST /accounts/{account_id}/basin-catalog/{bucket_name}/credential",
    errors.createCatalogCredential,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      body: { token: input.token },
    }),
  );

  /** `GET /accounts/{account_id}/basin-catalog/{bucket_name}/credential/status` */
  readonly getCatalogCredentialStatus = method<
    GetCatalogCredentialStatusInput,
    GetCatalogCredentialStatusOutput,
    Errors<"getCatalogCredentialStatus">
  >(
    this,
    "GET /accounts/{account_id}/basin-catalog/{bucket_name}/credential/status",
    errors.getCatalogCredentialStatus,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
    }),
  );

  /** `GET /accounts/{account_id}/basin-catalog` */
  readonly listCatalogs = method<
    ListCatalogsInput,
    ListCatalogsOutput,
    Errors<"listCatalogs">
  >(
    this,
    "GET /accounts/{account_id}/basin-catalog",
    errors.listCatalogs,
    (input) => ({ path: { account_id: input.account_id } }),
  );

  /** `GET /accounts/{account_id}/basin-catalog/{bucket_name}` */
  readonly getCatalog = method<
    GetCatalogInput,
    GetCatalogOutput,
    Errors<"getCatalog">
  >(
    this,
    "GET /accounts/{account_id}/basin-catalog/{bucket_name}",
    errors.getCatalog,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
    }),
  );

  /** `POST /accounts/{account_id}/basin-catalog/{bucket_name}/enable` */
  readonly enableCatalog = method<
    EnableCatalogInput,
    EnableCatalogOutput,
    Errors<"enableCatalog">
  >(
    this,
    "POST /accounts/{account_id}/basin-catalog/{bucket_name}/enable",
    errors.enableCatalog,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      body: { jurisdiction: input.jurisdiction, credential: input.credential },
    }),
  );

  /** `POST /accounts/{account_id}/basin-catalog/{bucket_name}/disable` */
  readonly disableCatalog = method<
    DisableCatalogInput,
    DisableCatalogOutput,
    Errors<"disableCatalog">
  >(
    this,
    "POST /accounts/{account_id}/basin-catalog/{bucket_name}/disable",
    errors.disableCatalog,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
    }),
  );

  /** `POST /accounts/{account_id}/basin-catalog/{bucket_name}/delete` */
  readonly deleteCatalog = method<
    DeleteCatalogInput,
    DeleteCatalogOutput,
    Errors<"deleteCatalog">
  >(
    this,
    "POST /accounts/{account_id}/basin-catalog/{bucket_name}/delete",
    errors.deleteCatalog,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      query: { force: input.force },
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

  /** `GET /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration` */
  readonly listEventNotificationRules = method<
    ListEventNotificationRulesInput,
    ListEventNotificationRulesOutput,
    Errors<"listEventNotificationRules">
  >(
    this,
    "GET /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration",
    errors.listEventNotificationRules,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `GET /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}` */
  readonly getEventNotificationRules = method<
    GetEventNotificationRulesInput,
    GetEventNotificationRulesOutput,
    Errors<"getEventNotificationRules">
  >(
    this,
    "GET /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}",
    errors.getEventNotificationRules,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        queue_id: input.queue_id,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `PUT /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}` */
  readonly addEventNotificationRules = method<
    AddEventNotificationRulesInput,
    AddEventNotificationRulesOutput,
    Errors<"addEventNotificationRules">
  >(
    this,
    "PUT /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}",
    errors.addEventNotificationRules,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        queue_id: input.queue_id,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body: { rules: input.rules },
    }),
  );

  /** `DELETE /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}` */
  readonly deleteEventNotificationRules = method<
    DeleteEventNotificationRulesInput,
    DeleteEventNotificationRulesOutput,
    Errors<"deleteEventNotificationRules">
  >(
    this,
    "DELETE /accounts/{account_id}/event_notifications/r2/{bucket_name}/configuration/queues/{queue_id}",
    errors.deleteEventNotificationRules,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        queue_id: input.queue_id,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
      body:
        input.ruleIds === undefined ? undefined : { ruleIds: input.ruleIds },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/jobs` */
  readonly listJobs = method<ListJobsInput, ListJobsOutput, Errors<"listJobs">>(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/jobs",
    errors.listJobs,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      query: {
        jobType: input.jobType,
        status: input.status,
        maxKeys: input.maxKeys,
        continuationToken: input.continuationToken,
      },
      header: { "cf-r2-jurisdiction": input["cf-r2-jurisdiction"] },
    }),
  );

  /** `POST /accounts/{account_id}/r2/buckets/{bucket_name}/jobs` */
  readonly createJob = method<
    CreateJobInput,
    CreateJobOutput,
    Errors<"createJob">
  >(
    this,
    "POST /accounts/{account_id}/r2/buckets/{bucket_name}/jobs",
    errors.createJob,
    (input) => ({
      path: { account_id: input.account_id, bucket_name: input.bucket_name },
      header: {
        "cf-r2-jurisdiction": input["cf-r2-jurisdiction"],
        "cf-r2-data-catalog-check": input["cf-r2-data-catalog-check"],
      },
      body: {
        jobType: input.jobType,
        prefix: input.prefix,
        sourceStorageClass: input.sourceStorageClass,
        destinationStorageClass: input.destinationStorageClass,
      },
    }),
  );

  /** `GET /accounts/{account_id}/r2/buckets/{bucket_name}/jobs/{job_id}` */
  readonly getJob = method<GetJobInput, GetJobOutput, Errors<"getJob">>(
    this,
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/jobs/{job_id}",
    errors.getJob,
    (input) => ({
      path: {
        account_id: input.account_id,
        bucket_name: input.bucket_name,
        job_id: input.job_id,
      },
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
}
