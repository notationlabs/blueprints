// Generated from bucket.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  location: ["APAC", "EEUR", "ENAM", "WEUR", "WNAM", "OC", "auto"],
  storage_class: ["Standard", "InfrequentAccess"],
  "cors.rules[].allowed.methods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
  "lifecycle.rules[].deleteObjectsTransition.condition.type": ["Age", "Date"],
  "lifecycle.rules[].abortMultipartUploadsTransition.condition.type": ["Age"],
  "lifecycle.rules[].storageClassTransitions[].condition.type": ["Age", "Date"],
  "lifecycle.rules[].storageClassTransitions[].storageClass": [
    "InfrequentAccess",
  ],
  "lock.rules[].condition.type": ["Age", "Date", "Indefinite"],
  "sippy.source.provider": ["aws", "gcs", "s3", "azure"],
  "sippy.destination.provider": ["r2"],
} as const;

/** The values of `jurisdiction`. */
export type BucketJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `location`. */
export type BucketLocation = (typeof values.location)[number];

/** The values of `storage_class`. */
export type BucketStorageClass = (typeof values.storage_class)[number];

/** The values of `cors.rules[].allowed.methods`. */
export type BucketCorsRulesAllowedMethods =
  (typeof values)["cors.rules[].allowed.methods"][number];

/** The values of `lifecycle.rules[].deleteObjectsTransition.condition.type`. */
export type BucketLifecycleRulesDeleteObjectsTransitionConditionType =
  (typeof values)["lifecycle.rules[].deleteObjectsTransition.condition.type"][number];

/** The values of `lifecycle.rules[].abortMultipartUploadsTransition.condition.type`. */
export type BucketLifecycleRulesAbortMultipartUploadsTransitionConditionType =
  (typeof values)["lifecycle.rules[].abortMultipartUploadsTransition.condition.type"][number];

/** The values of `lifecycle.rules[].storageClassTransitions[].condition.type`. */
export type BucketLifecycleRulesStorageClassTransitionsConditionType =
  (typeof values)["lifecycle.rules[].storageClassTransitions[].condition.type"][number];

/** The values of `lifecycle.rules[].storageClassTransitions[].storageClass`. */
export type BucketLifecycleRulesStorageClassTransitionsStorageClass =
  (typeof values)["lifecycle.rules[].storageClassTransitions[].storageClass"][number];

/** The values of `lock.rules[].condition.type`. */
export type BucketLockRulesConditionType =
  (typeof values)["lock.rules[].condition.type"][number];

/** The values of `sippy.source.provider`. */
export type BucketSippySourceProvider =
  (typeof values)["sippy.source.provider"][number];

/** The values of `sippy.destination.provider`. */
export type BucketSippyDestinationProvider =
  (typeof values)["sippy.destination.provider"][number];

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
