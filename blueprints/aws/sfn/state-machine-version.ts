// Generated from state-machine-version.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  status: ["ACTIVE", "DELETING"],
  type: ["STANDARD", "EXPRESS"],
  "loggingConfiguration.level": ["ALL", "ERROR", "FATAL", "OFF"],
  "encryptionConfiguration.type": ["AWS_OWNED_KEY", "CUSTOMER_MANAGED_KMS_KEY"],
} as const;

/** The values of `status`. */
export type StateMachineVersionStatus = (typeof values.status)[number];

/** The values of `type`. */
export type StateMachineVersionType = (typeof values.type)[number];

/** The values of `loggingConfiguration.level`. */
export type StateMachineVersionLoggingConfigurationLevel =
  (typeof values)["loggingConfiguration.level"][number];

/** The values of `encryptionConfiguration.type`. */
export type StateMachineVersionEncryptionConfigurationType =
  (typeof values)["encryptionConfiguration.type"][number];

/** The Step Functions state machine version, with the fields of all of its calls. */
export type StateMachineVersion = {
  stateMachineVersionArn: string;
  stateMachineArn?: string;
  description?: string;
  name?: string;
  status?: StateMachineVersionStatus;
  definition?: string;
  roleArn?: string;
  type?: StateMachineVersionType;
  creationDate?: Date;
  loggingConfiguration?: {
    level?: StateMachineVersionLoggingConfigurationLevel;
    includeExecutionData?: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup?: { logGroupArn?: string } }>;
  };
  tracingConfiguration?: { enabled?: boolean };
  revisionId?: string;
  encryptionConfiguration?: {
    kmsKeyId?: string;
    kmsDataKeyReusePeriodSeconds?: number;
    type?: StateMachineVersionEncryptionConfigurationType;
  };
};
