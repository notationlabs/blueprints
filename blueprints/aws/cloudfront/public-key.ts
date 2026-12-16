// Generated from public-key.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The CloudFront public key, with the fields of all of its calls. */
export type PublicKey = {
  Id: string;
  CallerReference?: string;
  Name?: string;
  EncodedKey?: string;
  Comment?: string;
  CreatedTime?: Date;
  ETag?: string;
};
