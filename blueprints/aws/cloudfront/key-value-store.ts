// Generated from key-value-store.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "ImportSource.SourceType": ["S3"],
  Status: ["PROVISIONING", "READY", "IMPORT_FAILURE"],
} as const;

/** The values of `ImportSource.SourceType`. */
export type KeyValueStoreImportSourceSourceType =
  (typeof values)["ImportSource.SourceType"][number];

/** The values of `Status`. */
export type KeyValueStoreStatus = (typeof values.Status)[number];

/** The CloudFront KeyValueStore, with the fields of all of its calls. */
export type KeyValueStore = {
  Name?: string;
  Id?: string;
  ARN: string;
  Comment?: string;
  ImportSource?: {
    SourceType?: KeyValueStoreImportSourceSourceType;
    SourceARN?: string;
  };
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: KeyValueStoreStatus;
  LastModifiedTime?: Date;
  ETag?: string;
};
