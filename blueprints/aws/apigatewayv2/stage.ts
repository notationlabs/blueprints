// Generated from stage.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "DefaultRouteSettings.LoggingLevel": ["ERROR", "INFO", "OFF"],
  "RouteSettings[].LoggingLevel": ["ERROR", "INFO", "OFF"],
} as const;

/** The values of `DefaultRouteSettings.LoggingLevel`. */
export type StageDefaultRouteSettingsLoggingLevel =
  (typeof values)["DefaultRouteSettings.LoggingLevel"][number];

/** The values of `RouteSettings[].LoggingLevel`. */
export type StageRouteSettingsLoggingLevel =
  (typeof values)["RouteSettings[].LoggingLevel"][number];

/** The API Gateway v2 stage, with the fields of all of its calls. */
export type Stage = {
  ApiId: string;
  StageName: string;
  AccessLogSettings?: { DestinationArn?: string; Format?: string };
  ApiGatewayManaged?: boolean;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  CreatedDate?: Date;
  DefaultRouteSettings?: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled?: boolean;
    LoggingLevel?: StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  LastDeploymentStatusMessage?: string;
  LastUpdatedDate?: Date;
  RouteSettings?: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit?: number;
      ThrottlingRateLimit?: number;
    }
  >;
  StageVariables?: Record<string, string>;
  Tags?: Record<string, string>;
};
