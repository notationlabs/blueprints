// Generated from vector-index.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  dataType: ["float32"],
  distanceMetric: ["euclidean", "cosine"],
  indexMode: ["CLASSIC", "ENHANCED"],
  "encryptionConfiguration.sseType": ["AES256", "aws:kms"],
  "metadataConfiguration.textSearchConfigurations[].language": [
    "en",
    "fr",
    "es",
    "pt",
    "it",
    "de",
    "nl",
    "zh",
    "ja",
    "ko",
  ],
  "metadataConfiguration.textSearchConfigurations[].status": [
    "ACTIVE",
    "BUILDING",
  ],
} as const;

/** The values of `dataType`. */
export type IndexDataType = (typeof values.dataType)[number];

/** The values of `distanceMetric`. */
export type IndexDistanceMetric = (typeof values.distanceMetric)[number];

/** The values of `indexMode`. */
export type IndexMode = (typeof values.indexMode)[number];

/** The values of `encryptionConfiguration.sseType`. */
export type IndexEncryptionConfigurationSseType =
  (typeof values)["encryptionConfiguration.sseType"][number];

/** The values of `metadataConfiguration.textSearchConfigurations[].language`. */
export type IndexMetadataConfigurationTextSearchConfigurationsLanguage =
  (typeof values)["metadataConfiguration.textSearchConfigurations[].language"][number];

/** The values of `metadataConfiguration.textSearchConfigurations[].status`. */
export type IndexMetadataConfigurationTextSearchConfigurationsStatus =
  (typeof values)["metadataConfiguration.textSearchConfigurations[].status"][number];

/** The S3 Vectors vector index, with the fields of all of its calls. */
export type Index = {
  vectorBucketName?: string;
  indexName?: string;
  indexArn: string;
  creationTime?: Date;
  dataType?: IndexDataType;
  dimension?: number;
  distanceMetric?: IndexDistanceMetric;
  indexMode?: IndexMode;
  encryptionConfiguration?: {
    sseType?: IndexEncryptionConfigurationSseType;
    kmsKeyArn?: string;
  };
  metadataConfiguration?: {
    nonFilterableMetadataKeys?: Array<string>;
    textSearchConfigurations?: Array<{
      metadataKey?: string;
      language?: IndexMetadataConfigurationTextSearchConfigurationsLanguage;
      status?: IndexMetadataConfigurationTextSearchConfigurationsStatus;
    }>;
  };
  tags?: Record<string, string>;
};
