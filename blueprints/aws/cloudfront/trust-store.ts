// Generated from trust-store.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = { Status: ["pending", "active", "failed"] } as const;

/** The values of `Status`. */
export type TrustStoreStatus = (typeof values.Status)[number];

/** The CloudFront trust store, with the fields of all of its calls. */
export type TrustStore = {
  Id: string;
  Arn?: string;
  Name?: string;
  CaCertificatesBundleSource?: {
    CaCertificatesBundleS3Location?: {
      Bucket?: string;
      Key?: string;
      Region?: string;
      Version?: string;
    };
  };
  UseClientCertificateOCSPEndpoint?: boolean;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: TrustStoreStatus;
  NumberOfCaCertificates?: number;
  Reason?: string;
  LastModifiedTime?: Date;
  ETag?: string;
};
