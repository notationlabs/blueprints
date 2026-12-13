// Generated from field-level-encryption-profile.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The CloudFront field-level encryption profile, with the fields of all of its calls. */
export type FieldLevelEncryptionProfile = {
  Id: string;
  ETag?: string;
  LastModifiedTime?: Date;
  Name?: string;
  CallerReference?: string;
  Comment?: string;
  EncryptionEntities?: {
    Quantity?: number;
    Items?: Array<{
      PublicKeyId?: string;
      ProviderId?: string;
      FieldPatterns?: { Quantity?: number; Items?: Array<string> };
    }>;
  };
};
