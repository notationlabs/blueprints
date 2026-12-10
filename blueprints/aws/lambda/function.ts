// Generated from function.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  Runtime: [
    "nodejs",
    "nodejs4.3",
    "nodejs6.10",
    "nodejs8.10",
    "nodejs10.x",
    "nodejs12.x",
    "nodejs14.x",
    "nodejs16.x",
    "nodejs18.x",
    "nodejs20.x",
    "nodejs22.x",
    "nodejs24.x",
    "java8",
    "java8.al2",
    "java11",
    "java17",
    "java21",
    "java25",
    "python2.7",
    "python3.6",
    "python3.7",
    "python3.8",
    "python3.9",
    "python3.10",
    "python3.11",
    "python3.12",
    "python3.13",
    "python3.14",
    "dotnetcore1.0",
    "dotnetcore2.0",
    "dotnetcore2.1",
    "dotnetcore3.1",
    "dotnet6",
    "dotnet8",
    "dotnet10",
    "nodejs4.3-edge",
    "go1.x",
    "ruby2.5",
    "ruby2.7",
    "ruby3.2",
    "ruby3.3",
    "ruby3.4",
    "ruby4.0",
    "provided",
    "provided.al2",
    "provided.al2023",
    "nodejs26.x",
    "python3.15",
    "java8.al2023",
    "java11.al2023",
    "java17.al2023",
    "custom",
  ],
  "Code.S3ObjectStorageMode": ["COPY", "REFERENCE"],
  PackageType: ["Zip", "Image"],
  "TracingConfig.Mode": ["Active", "PassThrough"],
  "FileSystemConfigs[].S3FilesConfig.DirectS3Read": [
    "ENABLED",
    "DISABLED",
    "AUTO",
  ],
  Architectures: ["x86_64", "arm64"],
  "SnapStart.ApplyOn": ["PublishedVersions", "None"],
  "SnapStart.OptimizationStatus": ["On", "Off"],
  "LoggingConfig.LogFormat": ["JSON", "Text"],
  "LoggingConfig.ApplicationLogLevel": [
    "TRACE",
    "DEBUG",
    "INFO",
    "WARN",
    "ERROR",
    "FATAL",
  ],
  "LoggingConfig.SystemLogLevel": ["DEBUG", "INFO", "WARN"],
  "TenancyConfig.TenantIsolationMode": ["PER_TENANT"],
  "AcceleratorConfig.AcceleratorMemorySize": [3, 6, 12, 16, 24, 48],
  UpdateRuntimeOn: ["Auto", "Manual", "FunctionUpdate"],
  RecursiveLoop: ["Allow", "Terminate"],
  State: [
    "Pending",
    "Active",
    "Inactive",
    "Failed",
    "Deactivating",
    "Deactivated",
    "ActiveNonInvocable",
    "Deleting",
  ],
  StateReasonCode: [
    "Idle",
    "Creating",
    "Restoring",
    "EniLimitExceeded",
    "InsufficientRolePermissions",
    "InvalidConfiguration",
    "InternalError",
    "SubnetOutOfIPAddresses",
    "InvalidSubnet",
    "InvalidSecurityGroup",
    "ImageDeleted",
    "ImageAccessDenied",
    "InvalidImage",
    "KMSKeyAccessDenied",
    "KMSKeyNotFound",
    "InvalidStateKMSKey",
    "DisabledKMSKey",
    "EFSIOError",
    "EFSMountConnectivityError",
    "EFSMountFailure",
    "EFSMountTimeout",
    "InvalidRuntime",
    "InvalidZipFileException",
    "FunctionError",
    "ServiceQuotaExceededException",
    "VcpuLimitExceeded",
    "CapacityProviderScalingLimitExceeded",
    "InsufficientCapacity",
    "EC2RequestLimitExceeded",
    "FunctionError.InitTimeout",
    "FunctionError.RuntimeInitError",
    "FunctionError.ExtensionInitError",
    "FunctionError.InvalidEntryPoint",
    "FunctionError.InvalidWorkingDirectory",
    "FunctionError.PermissionDenied",
    "FunctionError.TooManyExtensions",
    "FunctionError.InitResourceExhausted",
    "DisallowedByVpcEncryptionControl",
    "DrainingDurableExecutions",
    "IncompatibleAcceleratorInstanceTypes",
    "DependencyError",
  ],
  LastUpdateStatus: ["Successful", "Failed", "InProgress"],
  LastUpdateStatusReasonCode: [
    "EniLimitExceeded",
    "InsufficientRolePermissions",
    "InvalidConfiguration",
    "InternalError",
    "SubnetOutOfIPAddresses",
    "InvalidSubnet",
    "InvalidSecurityGroup",
    "ImageDeleted",
    "ImageAccessDenied",
    "InvalidImage",
    "KMSKeyAccessDenied",
    "KMSKeyNotFound",
    "InvalidStateKMSKey",
    "DisabledKMSKey",
    "EFSIOError",
    "EFSMountConnectivityError",
    "EFSMountFailure",
    "EFSMountTimeout",
    "InvalidRuntime",
    "InvalidZipFileException",
    "FunctionError",
    "ServiceQuotaExceededException",
    "VcpuLimitExceeded",
    "CapacityProviderScalingLimitExceeded",
    "InsufficientCapacity",
    "EC2RequestLimitExceeded",
    "FunctionError.InitTimeout",
    "FunctionError.RuntimeInitError",
    "FunctionError.ExtensionInitError",
    "FunctionError.InvalidEntryPoint",
    "FunctionError.InvalidWorkingDirectory",
    "FunctionError.PermissionDenied",
    "FunctionError.TooManyExtensions",
    "FunctionError.InitResourceExhausted",
    "DisallowedByVpcEncryptionControl",
    "IncompatibleAcceleratorInstanceTypes",
    "DependencyError",
    "Creating",
  ],
} as const;

/** The values of `Runtime`. */
export type FunctionRuntime = (typeof values.Runtime)[number];

/** The values of `Code.S3ObjectStorageMode`. */
export type FunctionCodeS3ObjectStorageMode =
  (typeof values)["Code.S3ObjectStorageMode"][number];

/** The values of `PackageType`. */
export type FunctionPackageType = (typeof values.PackageType)[number];

/** The values of `TracingConfig.Mode`. */
export type FunctionTracingConfigMode =
  (typeof values)["TracingConfig.Mode"][number];

/** The values of `FileSystemConfigs[].S3FilesConfig.DirectS3Read`. */
export type FunctionFileSystemConfigsS3FilesConfigDirectS3Read =
  (typeof values)["FileSystemConfigs[].S3FilesConfig.DirectS3Read"][number];

/** The values of `Architectures`. */
export type FunctionArchitectures = (typeof values.Architectures)[number];

/** The values of `SnapStart.ApplyOn`. */
export type FunctionSnapStartApplyOn =
  (typeof values)["SnapStart.ApplyOn"][number];

/** The values of `SnapStart.OptimizationStatus`. */
export type FunctionSnapStartOptimizationStatus =
  (typeof values)["SnapStart.OptimizationStatus"][number];

/** The values of `LoggingConfig.LogFormat`. */
export type FunctionLoggingConfigLogFormat =
  (typeof values)["LoggingConfig.LogFormat"][number];

/** The values of `LoggingConfig.ApplicationLogLevel`. */
export type FunctionLoggingConfigApplicationLogLevel =
  (typeof values)["LoggingConfig.ApplicationLogLevel"][number];

/** The values of `LoggingConfig.SystemLogLevel`. */
export type FunctionLoggingConfigSystemLogLevel =
  (typeof values)["LoggingConfig.SystemLogLevel"][number];

/** The values of `TenancyConfig.TenantIsolationMode`. */
export type FunctionTenancyConfigTenantIsolationMode =
  (typeof values)["TenancyConfig.TenantIsolationMode"][number];

/** The values of `AcceleratorConfig.AcceleratorMemorySize`. */
export type FunctionAcceleratorConfigAcceleratorMemorySize =
  (typeof values)["AcceleratorConfig.AcceleratorMemorySize"][number];

/** The values of `UpdateRuntimeOn`. */
export type FunctionUpdateRuntimeOn = (typeof values.UpdateRuntimeOn)[number];

/** The values of `RecursiveLoop`. */
export type FunctionRecursiveLoop = (typeof values.RecursiveLoop)[number];

/** The values of `State`. */
export type FunctionState = (typeof values.State)[number];

/** The values of `StateReasonCode`. */
export type FunctionStateReasonCode = (typeof values.StateReasonCode)[number];

/** The values of `LastUpdateStatus`. */
export type FunctionLastUpdateStatus = (typeof values.LastUpdateStatus)[number];

/** The values of `LastUpdateStatusReasonCode`. */
export type FunctionLastUpdateStatusReasonCode =
  (typeof values.LastUpdateStatusReasonCode)[number];

/** The Lambda function, with the fields of all of its calls. */
export type Function = {
  FunctionName: string;
  FunctionArn?: string;
  Runtime?: FunctionRuntime;
  Role?: string;
  Handler?: string;
  Code?: {
    ZipFile?: Uint8Array;
    S3Bucket?: string;
    S3Key?: string;
    S3ObjectVersion?: string;
    S3ObjectStorageMode?: FunctionCodeS3ObjectStorageMode;
    ImageUri?: string;
    SourceKMSKeyArn?: string;
    RepositoryType?: string;
    Location?: string;
    ResolvedImageUri?: string;
    ResolvedS3Object?: {
      S3Bucket?: string;
      S3Key?: string;
      S3ObjectVersion?: string;
    };
    Error?: { ErrorCode?: string; Message?: string };
  };
  Description?: string;
  Timeout?: number;
  MemorySize?: number;
  PackageType?: FunctionPackageType;
  VpcConfig?: {
    SubnetIds?: Array<string>;
    SecurityGroupIds?: Array<string>;
    Ipv6AllowedForDualStack?: boolean;
    VpcId?: string;
  };
  DeadLetterConfig?: { TargetArn?: string };
  Environment?: {
    Variables?: Record<string, string>;
    Error?: { ErrorCode?: string; Message?: string };
  };
  KMSKeyArn?: string;
  TracingConfig?: { Mode?: FunctionTracingConfigMode };
  Layers?: Array<{
    Arn?: string;
    CodeSize?: number;
    SigningProfileVersionArn?: string;
    SigningJobArn?: string;
  }>;
  FileSystemConfigs?: Array<{
    Arn?: string;
    LocalMountPath?: string;
    S3FilesConfig?: {
      DirectS3Read?: FunctionFileSystemConfigsS3FilesConfigDirectS3Read;
    };
  }>;
  CodeSigningConfigArn?: string;
  ImageConfig?: {
    EntryPoint?: Array<string>;
    Command?: Array<string>;
    WorkingDirectory?: string;
  };
  Architectures?: Array<FunctionArchitectures>;
  EphemeralStorage?: { Size?: number };
  SnapStart?: {
    ApplyOn?: FunctionSnapStartApplyOn;
    OptimizationStatus?: FunctionSnapStartOptimizationStatus;
  };
  LoggingConfig?: {
    LogFormat?: FunctionLoggingConfigLogFormat;
    ApplicationLogLevel?: FunctionLoggingConfigApplicationLogLevel;
    SystemLogLevel?: FunctionLoggingConfigSystemLogLevel;
    LogGroup?: string;
  };
  TenancyConfig?: {
    TenantIsolationMode?: FunctionTenancyConfigTenantIsolationMode;
  };
  DurableConfig?: {
    KMSKeyArn?: string;
    RetentionPeriodInDays?: number;
    ExecutionTimeout?: number;
  };
  CapacityProviderConfig?: {
    LambdaManagedInstancesCapacityProviderConfig?: {
      CapacityProviderArn?: string;
      PerExecutionEnvironmentMaxConcurrency?: number;
      ExecutionEnvironmentMemoryGiBPerVCpu?: number;
    };
  };
  RuntimeConfig?: { RuntimeArn?: string; RuntimeAlias?: string };
  AcceleratorConfig?: {
    AcceleratorMemorySize?: FunctionAcceleratorConfigAcceleratorMemorySize;
  };
  RuntimeVersionConfig?: {
    RuntimeVersionArn?: string;
    Error?: { ErrorCode?: string; Message?: string };
  };
  UpdateRuntimeOn?: FunctionUpdateRuntimeOn;
  RuntimeVersionArn?: string;
  RecursiveLoop?: FunctionRecursiveLoop;
  Concurrency?: { ReservedConcurrentExecutions?: number };
  Tags?: Record<string, string>;
  CodeSize?: number;
  CodeSha256?: string;
  LastModified?: string;
  Version?: string;
  MasterArn?: string;
  ConfigSha256?: string;
  SigningProfileVersionArn?: string;
  SigningJobArn?: string;
  State?: FunctionState;
  StateReason?: string;
  StateReasonCode?: FunctionStateReasonCode;
  LastUpdateStatus?: FunctionLastUpdateStatus;
  LastUpdateStatusReason?: string;
  LastUpdateStatusReasonCode?: FunctionLastUpdateStatusReasonCode;
  RevisionId?: string;
};
