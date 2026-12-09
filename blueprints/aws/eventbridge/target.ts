// Generated from target.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "EcsParameters.LaunchType": ["EC2", "FARGATE", "EXTERNAL"],
  "EcsParameters.NetworkConfiguration.awsvpcConfiguration.AssignPublicIp": [
    "ENABLED",
    "DISABLED",
  ],
  "EcsParameters.PlacementConstraints[].type": ["distinctInstance", "memberOf"],
  "EcsParameters.PlacementStrategy[].type": ["random", "spread", "binpack"],
  "EcsParameters.PropagateTags": ["TASK_DEFINITION"],
} as const;

/** The values of `EcsParameters.LaunchType`. */
export type TargetEcsParametersLaunchType =
  (typeof values)["EcsParameters.LaunchType"][number];

/** The values of `EcsParameters.NetworkConfiguration.awsvpcConfiguration.AssignPublicIp`. */
export type TargetEcsParametersNetworkConfigurationAwsvpcConfigurationAssignPublicIp =
  (typeof values)["EcsParameters.NetworkConfiguration.awsvpcConfiguration.AssignPublicIp"][number];

/** The values of `EcsParameters.PlacementConstraints[].type`. */
export type TargetEcsParametersPlacementConstraintsType =
  (typeof values)["EcsParameters.PlacementConstraints[].type"][number];

/** The values of `EcsParameters.PlacementStrategy[].type`. */
export type TargetEcsParametersPlacementStrategyType =
  (typeof values)["EcsParameters.PlacementStrategy[].type"][number];

/** The values of `EcsParameters.PropagateTags`. */
export type TargetEcsParametersPropagateTags =
  (typeof values)["EcsParameters.PropagateTags"][number];

/** The EventBridge target, with the fields of all of its calls. */
export type Target = {
  Rule: string;
  EventBusName: string;
  Id: string;
  Arn?: string;
  RoleArn?: string;
  Input?: string;
  InputPath?: string;
  InputTransformer?: {
    InputPathsMap?: Record<string, string>;
    InputTemplate?: string;
  };
  KinesisParameters?: { PartitionKeyPath?: string };
  RunCommandParameters?: {
    RunCommandTargets?: Array<{ Key?: string; Values?: Array<string> }>;
  };
  EcsParameters?: {
    TaskDefinitionArn?: string;
    TaskCount?: number;
    LaunchType?: TargetEcsParametersLaunchType;
    NetworkConfiguration?: {
      awsvpcConfiguration?: {
        Subnets?: Array<string>;
        SecurityGroups?: Array<string>;
        AssignPublicIp?: TargetEcsParametersNetworkConfigurationAwsvpcConfigurationAssignPublicIp;
      };
    };
    PlatformVersion?: string;
    Group?: string;
    CapacityProviderStrategy?: Array<{
      capacityProvider?: string;
      weight?: number;
      base?: number;
    }>;
    EnableECSManagedTags?: boolean;
    EnableExecuteCommand?: boolean;
    PlacementConstraints?: Array<{
      type?: TargetEcsParametersPlacementConstraintsType;
      expression?: string;
    }>;
    PlacementStrategy?: Array<{
      type?: TargetEcsParametersPlacementStrategyType;
      field?: string;
    }>;
    PropagateTags?: TargetEcsParametersPropagateTags;
    ReferenceId?: string;
    Tags?: Array<{ Key?: string; Value?: string }>;
  };
  BatchParameters?: {
    JobDefinition?: string;
    JobName?: string;
    ArrayProperties?: { Size?: number };
    RetryStrategy?: { Attempts?: number };
  };
  SqsParameters?: { MessageGroupId?: string };
  HttpParameters?: {
    PathParameterValues?: Array<string>;
    HeaderParameters?: Record<string, string>;
    QueryStringParameters?: Record<string, string>;
  };
  RedshiftDataParameters?: {
    SecretManagerArn?: string;
    Database?: string;
    DbUser?: string;
    Sql?: string;
    StatementName?: string;
    WithEvent?: boolean;
    Sqls?: Array<string>;
  };
  SageMakerPipelineParameters?: {
    PipelineParameterList?: Array<{ Name?: string; Value?: string }>;
  };
  DeadLetterConfig?: { Arn?: string };
  RetryPolicy?: {
    MaximumRetryAttempts?: number;
    MaximumEventAgeInSeconds?: number;
  };
  AppSyncParameters?: { GraphQLOperation?: string };
};
