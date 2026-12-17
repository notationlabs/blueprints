// Generated from vector-bucket.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "encryptionConfiguration.sseType": ["AES256", "aws:kms"],
  defaultIndexMode: ["CLASSIC", "ENHANCED"],
  "vectorBucketLoggingStatus.loggingEnabled.targetObjectKeyFormat.partitionedPrefix.partitionDateSource":
    ["EventTime", "DeliveryTime"],
} as const;

/** The values of `encryptionConfiguration.sseType`. */
export type VectorBucketEncryptionConfigurationSseType =
  (typeof values)["encryptionConfiguration.sseType"][number];

/** The values of `defaultIndexMode`. */
export type VectorBucketDefaultIndexMode =
  (typeof values.defaultIndexMode)[number];

/** The values of `vectorBucketLoggingStatus.loggingEnabled.targetObjectKeyFormat.partitionedPrefix.partitionDateSource`. */
export type VectorBucketLoggingStatusLoggingEnabledTargetObjectKeyFormatPartitionedPrefixPartitionDateSource =
  (typeof values)["vectorBucketLoggingStatus.loggingEnabled.targetObjectKeyFormat.partitionedPrefix.partitionDateSource"][number];

/** The S3 Vectors vector bucket, with the fields of all of its calls. */
export type VectorBucket = {
  vectorBucketName?: string;
  vectorBucketArn: string;
  creationTime?: Date;
  encryptionConfiguration?: {
    sseType?: VectorBucketEncryptionConfigurationSseType;
    kmsKeyArn?: string;
  };
  defaultIndexMode?: VectorBucketDefaultIndexMode;
  tags?: Record<string, string>;
  vectorBucketLoggingStatus?: {
    loggingEnabled?: {
      targetBucket?: string;
      targetPrefix?: string;
      targetObjectKeyFormat?: {
        partitionedPrefix?: {
          partitionDateSource?: VectorBucketLoggingStatusLoggingEnabledTargetObjectKeyFormatPartitionedPrefixPartitionDateSource;
        };
      };
    };
  };
};
