// Generated from bucket.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  locationHint: ["apac", "eeur", "enam", "weur", "wnam", "oc", "auto"],
  location: ["APAC", "EEUR", "ENAM", "WEUR", "WNAM", "OC"],
  storage_class: ["Standard", "InfrequentAccess"],
} as const;

/** The values of `jurisdiction`. */
export type BucketJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `locationHint`. */
export type BucketLocationHint = (typeof values.locationHint)[number];

/** The values of `location`. */
export type BucketLocation = (typeof values.location)[number];

/** The values of `storage_class`. */
export type BucketStorageClass = (typeof values.storage_class)[number];

/** The R2 bucket, with the fields of all of its calls. */
export type Bucket = {
  account_id: string;
  name: string;
  jurisdiction: BucketJurisdiction;
  locationHint?: BucketLocationHint;
  location?: BucketLocation;
  storage_class?: BucketStorageClass;
  creation_date?: string;
  cors?: {
    rules?: Array<{
      id?: string;
      allowed?: {
        methods?: Array<string>;
        origins?: Array<string>;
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
        condition?: { type?: string; maxAge?: number; date?: string };
      };
      abortMultipartUploadsTransition?: {
        condition?: { type?: string; maxAge?: number };
      };
      storageClassTransitions?: Array<{
        condition?: { type?: string; maxAge?: number; date?: string };
        storageClass?: string;
      }>;
    }>;
  };
  lock?: {
    rules?: Array<{
      id?: string;
      enabled?: boolean;
      prefix?: string;
      condition?: { type?: string; maxAgeSeconds?: number; date?: string };
    }>;
  };
  managedDomain?: { enabled?: boolean };
  localUploads?: { enabled?: boolean };
  jobs?: Array<{ id?: string }>;
  resourceTags?: { tags?: Record<string, string> };
  customDomains?: Array<{ domain?: string }>;
  eventNotifications?: Array<{ queue_id?: string }>;
  sippy?: { enabled?: boolean };
  catalog?: { status?: string };
};
