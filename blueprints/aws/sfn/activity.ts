// Generated from activity.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "encryptionConfiguration.type": ["AWS_OWNED_KEY", "CUSTOMER_MANAGED_KMS_KEY"],
} as const;

/** The values of `encryptionConfiguration.type`. */
export type ActivityEncryptionConfigurationType =
  (typeof values)["encryptionConfiguration.type"][number];

/** The Step Functions activity, with the fields of all of its calls. */
export type Activity = {
  activityArn: string;
  name?: string;
  tags?: Array<{ key?: string; value?: string }>;
  encryptionConfiguration?: {
    kmsKeyId?: string;
    kmsDataKeyReusePeriodSeconds?: number;
    type?: ActivityEncryptionConfigurationType;
  };
  creationDate?: Date;
};
