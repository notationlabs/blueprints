// Generated from sippy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
  "source.provider": ["aws", "gcs", "s3", "azure"],
  "destination.provider": ["r2"],
} as const;

/** The values of `jurisdiction`. */
export type SippyJurisdiction = (typeof values.jurisdiction)[number];

/** The values of `source.provider`. */
export type SippySourceProvider = (typeof values)["source.provider"][number];

/** The values of `destination.provider`. */
export type SippyDestinationProvider =
  (typeof values)["destination.provider"][number];

/** The R2 Sippy, with the fields of all of its calls. */
export type Sippy = {
  account_id: string;
  bucket_name: string;
  jurisdiction: SippyJurisdiction;
  enabled?: boolean;
  source?: {
    provider?: SippySourceProvider;
    bucket?: string;
    region?: string;
    bucketUrl?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
    accountName?: string;
    container?: string;
    accountKey?: string;
    sasToken?: string;
    clientEmail?: string;
    privateKey?: string;
  };
  destination?: {
    provider?: SippyDestinationProvider;
    accessKeyId?: string;
    secretAccessKey?: string;
    account?: string;
    bucket?: string;
  };
};
