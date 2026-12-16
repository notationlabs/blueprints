// Generated from field-level-encryption-config.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "ContentTypeProfileConfig.ContentTypeProfiles.Items[].Format": ["URLEncoded"],
} as const;

/** The values of `ContentTypeProfileConfig.ContentTypeProfiles.Items[].Format`. */
export type FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat =
  (typeof values)["ContentTypeProfileConfig.ContentTypeProfiles.Items[].Format"][number];

/** The CloudFront field-level encryption config, with the fields of all of its calls. */
export type FieldLevelEncryption = {
  Id: string;
  ETag?: string;
  LastModifiedTime?: Date;
  CallerReference?: string;
  Comment?: string;
  QueryArgProfileConfig?: {
    ForwardWhenQueryArgProfileIsUnknown?: boolean;
    QueryArgProfiles?: {
      Quantity?: number;
      Items?: Array<{ QueryArg?: string; ProfileId?: string }>;
    };
  };
  ContentTypeProfileConfig?: {
    ForwardWhenContentTypeIsUnknown?: boolean;
    ContentTypeProfiles?: {
      Quantity?: number;
      Items?: Array<{
        Format?: FieldLevelEncryptionContentTypeProfileConfigContentTypeProfilesItemsFormat;
        ContentType?: string;
        ProfileId?: string;
      }>;
    };
  };
};
