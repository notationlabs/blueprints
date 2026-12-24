// Generated from local-uploads.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  jurisdiction: ["default", "eu", "us", "fedramp", "fedramp-high"],
} as const;

/** The values of `jurisdiction`. */
export type LocalUploadsConfigurationJurisdiction =
  (typeof values.jurisdiction)[number];

/** The R2 local uploads, with the fields of all of its calls. */
export type LocalUploadsConfiguration = {
  account_id: string;
  bucket_name: string;
  jurisdiction: LocalUploadsConfigurationJurisdiction;
  enabled?: boolean;
};
