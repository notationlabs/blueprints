// Generated from event-bus.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "LogConfig.IncludeDetail": ["NONE", "FULL"],
  "LogConfig.Level": ["OFF", "ERROR", "INFO", "TRACE"],
} as const;

/** The values of `LogConfig.IncludeDetail`. */
export type EventBusLogConfigIncludeDetail =
  (typeof values)["LogConfig.IncludeDetail"][number];

/** The values of `LogConfig.Level`. */
export type EventBusLogConfigLevel = (typeof values)["LogConfig.Level"][number];

/** The EventBridge event bus, with the fields of all of its calls. */
export type EventBus = {
  Name: string;
  Arn?: string;
  EventSourceName?: string;
  Description?: string;
  KmsKeyIdentifier?: string;
  DeadLetterConfig?: { Arn?: string };
  LogConfig?: {
    IncludeDetail?: EventBusLogConfigIncludeDetail;
    Level?: EventBusLogConfigLevel;
  };
  Policy?: string;
  Tags?: Array<{ Key?: string; Value?: string }>;
  CreationTime?: Date;
  LastModifiedTime?: Date;
  ManagedBy?: string;
};
