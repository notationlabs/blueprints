// Generated from state-machine.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  type: ["STANDARD", "EXPRESS"],
  "loggingConfiguration.level": ["ALL", "ERROR", "FATAL", "OFF"],
  "encryptionConfiguration.type": ["AWS_OWNED_KEY", "CUSTOMER_MANAGED_KMS_KEY"],
  status: ["ACTIVE", "DELETING"],
} as const;

/** The values of `type`. */
export type StateMachineType = (typeof values.type)[number];

/** The values of `loggingConfiguration.level`. */
export type StateMachineLoggingConfigurationLevel =
  (typeof values)["loggingConfiguration.level"][number];

/** The values of `encryptionConfiguration.type`. */
export type StateMachineEncryptionConfigurationType =
  (typeof values)["encryptionConfiguration.type"][number];

/** The values of `status`. */
export type StateMachineStatus = (typeof values.status)[number];

/** The Step Functions state machine, with the fields of all of its calls. */
export type StateMachine = {
  stateMachineArn: string;
  name?: string;
  definition?: string;
  roleArn?: string;
  type?: StateMachineType;
  loggingConfiguration?: {
    level?: StateMachineLoggingConfigurationLevel;
    includeExecutionData?: boolean;
    destinations?: Array<{ cloudWatchLogsLogGroup?: { logGroupArn?: string } }>;
  };
  tags?: Array<{ key?: string; value?: string }>;
  tracingConfiguration?: { enabled?: boolean };
  encryptionConfiguration?: {
    kmsKeyId?: string;
    kmsDataKeyReusePeriodSeconds?: number;
    type?: StateMachineEncryptionConfigurationType;
  };
  status?: StateMachineStatus;
  creationDate?: Date;
  label?: string;
  revisionId?: string;
  description?: string;
  updateDate?: Date;
};
