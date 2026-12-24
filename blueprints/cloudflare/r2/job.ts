// Generated from job.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  jobType: ["prefixDelete", "storageClassMigration"],
  sourceStorageClass: ["Standard", "InfrequentAccess"],
  destinationStorageClass: ["Standard", "InfrequentAccess"],
  status: ["ENQUEUED", "RUNNING", "COMPLETED", "FAILED", "CANCELLED"],
} as const;

/** The values of `jurisdiction`. */
export type JobJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `jobType`. */
export type JobType = (typeof values.jobType)[number];

/** The values of `sourceStorageClass`. */
export type JobSourceStorageClass = (typeof values.sourceStorageClass)[number];

/** The values of `destinationStorageClass`. */
export type JobDestinationStorageClass =
  (typeof values.destinationStorageClass)[number];

/** The values of `status`. */
export type JobStatus = (typeof values.status)[number];

/** The R2 bucket job, with the fields of all of its calls. */
export type Job = {
  account_id: string;
  bucket_name: string;
  jurisdiction: JobJurisdiction;
  id: string;
  jobType?: JobType;
  prefix?: string;
  sourceStorageClass?: JobSourceStorageClass;
  destinationStorageClass?: JobDestinationStorageClass;
  status?: JobStatus;
  startTime?: string;
  endTime?: string;
  deletedObjects?: number;
  isBucketClear?: boolean;
  migratedObjects?: number;
  migratedBytes?: number;
  migratedMetadataBytes?: number;
  skippedObjects?: number;
  skippedBytes?: number;
  failedObjects?: number;
  failedBytes?: number;
};
