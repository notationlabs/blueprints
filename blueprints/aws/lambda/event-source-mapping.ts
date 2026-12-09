// Generated from event-source-mapping.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  StartingPosition: ["TRIM_HORIZON", "LATEST", "AT_TIMESTAMP"],
  "MetricsConfig.Metrics": ["EventCount", "ErrorCount", "KafkaMetrics"],
  "LoggingConfig.SystemLogLevel": ["DEBUG", "INFO", "WARN"],
  State: [
    "Creating",
    "Enabling",
    "Enabled",
    "Disabling",
    "Disabled",
    "Updating",
    "Deleting",
  ],
  "SourceAccessConfigurations[].Type": [
    "BASIC_AUTH",
    "VPC_SUBNET",
    "VPC_SECURITY_GROUP",
    "SASL_SCRAM_512_AUTH",
    "SASL_SCRAM_256_AUTH",
    "VIRTUAL_HOST",
    "CLIENT_CERTIFICATE_TLS_AUTH",
    "SERVER_ROOT_CA_CERTIFICATE",
    "OAUTHBEARER_AUTH",
    "OAUTHBEARER_SCOPE",
    "OAUTHBEARER_AUDIENCE",
    "OAUTHBEARER_LOGICAL_CLUSTER",
    "OAUTHBEARER_IDENTITY_POOL",
    "IAM_AUTH",
    "IAM_OAUTHBEARER_AUTH",
  ],
  FunctionResponseTypes: ["ReportBatchItemFailures"],
  "AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat":
    ["JSON", "SOURCE"],
  "AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type":
    [
      "BASIC_AUTH",
      "CLIENT_CERTIFICATE_TLS_AUTH",
      "SERVER_ROOT_CA_CERTIFICATE",
      "OAUTHBEARER_AUTH",
    ],
  "AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute":
    ["KEY", "VALUE"],
  "SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat": [
    "JSON",
    "SOURCE",
  ],
  "SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type":
    [
      "BASIC_AUTH",
      "CLIENT_CERTIFICATE_TLS_AUTH",
      "SERVER_ROOT_CA_CERTIFICATE",
      "OAUTHBEARER_AUTH",
    ],
  "SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute":
    ["KEY", "VALUE"],
  "SelfManagedKafkaEventSourceConfig.ConsumptionMode": ["Stream", "Queue"],
  "DocumentDBEventSourceConfig.FullDocument": ["UpdateLookup", "Default"],
} as const;

/** The values of `StartingPosition`. */
export type EventSourceMappingStartingPosition =
  (typeof values.StartingPosition)[number];

/** The values of `MetricsConfig.Metrics`. */
export type EventSourceMappingMetricsConfigMetrics =
  (typeof values)["MetricsConfig.Metrics"][number];

/** The values of `LoggingConfig.SystemLogLevel`. */
export type EventSourceMappingLoggingConfigSystemLogLevel =
  (typeof values)["LoggingConfig.SystemLogLevel"][number];

/** The values of `State`. */
export type EventSourceMappingState = (typeof values.State)[number];

/** The values of `SourceAccessConfigurations[].Type`. */
export type EventSourceMappingSourceAccessConfigurationsType =
  (typeof values)["SourceAccessConfigurations[].Type"][number];

/** The values of `FunctionResponseTypes`. */
export type EventSourceMappingFunctionResponseTypes =
  (typeof values.FunctionResponseTypes)[number];

/** The values of `AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat`. */
export type EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat =
  (typeof values)["AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat"][number];

/** The values of `AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type`. */
export type EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType =
  (typeof values)["AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type"][number];

/** The values of `AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute`. */
export type EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute =
  (typeof values)["AmazonManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute"][number];

/** The values of `SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat`. */
export type EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat =
  (typeof values)["SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.EventRecordFormat"][number];

/** The values of `SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type`. */
export type EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType =
  (typeof values)["SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.AccessConfigs[].Type"][number];

/** The values of `SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute`. */
export type EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute =
  (typeof values)["SelfManagedKafkaEventSourceConfig.SchemaRegistryConfig.SchemaValidationConfigs[].Attribute"][number];

/** The values of `SelfManagedKafkaEventSourceConfig.ConsumptionMode`. */
export type EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode =
  (typeof values)["SelfManagedKafkaEventSourceConfig.ConsumptionMode"][number];

/** The values of `DocumentDBEventSourceConfig.FullDocument`. */
export type EventSourceMappingDocumentDBEventSourceConfigFullDocument =
  (typeof values)["DocumentDBEventSourceConfig.FullDocument"][number];

/** The Lambda event source mapping, with the fields of all of its calls. */
export type EventSourceMapping = {
  UUID: string;
  FunctionName?: string;
  FunctionArn?: string;
  Enabled?: boolean;
  StartingPosition?: EventSourceMappingStartingPosition;
  StartingPositionTimestamp?: Date;
  BatchSize?: number;
  MaximumBatchingWindowInSeconds?: number;
  ParallelizationFactor?: number;
  EventSourceArn?: string;
  FilterCriteria?: { Filters?: Array<{ Pattern?: string }> };
  FilterCriteriaError?: { ErrorCode?: string; Message?: string };
  KMSKeyArn?: string;
  MetricsConfig?: { Metrics?: Array<EventSourceMappingMetricsConfigMetrics> };
  LoggingConfig?: {
    SystemLogLevel?: EventSourceMappingLoggingConfigSystemLogLevel;
  };
  ScalingConfig?: { MaximumConcurrency?: number };
  LastModified?: Date;
  LastProcessingResult?: string;
  State?: EventSourceMappingState;
  StateTransitionReason?: string;
  DestinationConfig?: {
    OnSuccess?: { Destination?: string };
    OnFailure?: { Destination?: string };
  };
  Topics?: Array<string>;
  Queues?: Array<string>;
  SourceAccessConfigurations?: Array<{
    Type?: EventSourceMappingSourceAccessConfigurationsType;
    URI?: string;
  }>;
  MaximumRecordAgeInSeconds?: number;
  BisectBatchOnFunctionError?: boolean;
  MaximumRetryAttempts?: number;
  TumblingWindowInSeconds?: number;
  FunctionResponseTypes?: Array<EventSourceMappingFunctionResponseTypes>;
  AmazonManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: EventSourceMappingAmazonManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
  };
  SelfManagedKafkaEventSourceConfig?: {
    ConsumerGroupId?: string;
    SchemaRegistryConfig?: {
      SchemaRegistryURI?: string;
      EventRecordFormat?: EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigEventRecordFormat;
      AccessConfigs?: Array<{
        Type?: EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigAccessConfigsType;
        URI?: string;
      }>;
      SchemaValidationConfigs?: Array<{
        Attribute?: EventSourceMappingSelfManagedKafkaEventSourceConfigSchemaRegistryConfigSchemaValidationConfigsAttribute;
      }>;
    };
    ConsumptionMode?: EventSourceMappingSelfManagedKafkaEventSourceConfigConsumptionMode;
  };
  DocumentDBEventSourceConfig?: {
    DatabaseName?: string;
    CollectionName?: string;
    FullDocument?: EventSourceMappingDocumentDBEventSourceConfigFullDocument;
  };
  EventSourceMappingArn?: string;
  ProvisionedPollerConfig?: {
    MinimumPollers?: number;
    MaximumPollers?: number;
    PollerGroupName?: string;
  };
  Tags?: Record<string, string>;
};
