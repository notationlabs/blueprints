// Generated from origin-access-control.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  SigningProtocol: ["sigv4", "sigv4a"],
  SigningBehavior: ["never", "always", "no-override", "always-amz-auth"],
  OriginAccessControlOriginType: [
    "s3",
    "mediastore",
    "mediapackagev2",
    "lambda",
  ],
} as const;

/** The values of `SigningProtocol`. */
export type OriginAccessControlSigningProtocol =
  (typeof values.SigningProtocol)[number];

/** The values of `SigningBehavior`. */
export type OriginAccessControlSigningBehavior =
  (typeof values.SigningBehavior)[number];

/** The values of `OriginAccessControlOriginType`. */
export type OriginAccessControlOriginType =
  (typeof values.OriginAccessControlOriginType)[number];

/** The CloudFront origin access control, with the fields of all of its calls. */
export type OriginAccessControl = {
  Id: string;
  ETag?: string;
  Name?: string;
  Description?: string;
  SigningProtocol?: OriginAccessControlSigningProtocol;
  SigningBehavior?: OriginAccessControlSigningBehavior;
  OriginAccessControlOriginType?: OriginAccessControlOriginType;
};
