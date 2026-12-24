// Generated from bucket-tags.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The R2 bucket tags, with the fields of all of its calls. */
export type BucketTags = {
  account_id: string;
  bucket_name: string;
  tags?: Record<string, string>;
  name?: string;
  etag?: string;
  tags_updated_at?: string;
};
