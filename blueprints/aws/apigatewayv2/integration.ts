// Generated from integration.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  ConnectionType: ["INTERNET", "VPC_LINK"],
  ContentHandlingStrategy: ["CONVERT_TO_BINARY", "CONVERT_TO_TEXT"],
  IntegrationMethod: [
    "GET",
    "PUT",
    "POST",
    "DELETE",
    "PATCH",
    "OPTIONS",
    "HEAD",
    "ANY",
  ],
  IntegrationSubtype: [
    "EventBridge-PutEvents",
    "SQS-SendMessage",
    "SQS-ReceiveMessage",
    "SQS-DeleteMessage",
    "SQS-PurgeQueue",
    "AppConfig-GetConfiguration",
    "Kinesis-PutRecord",
    "StepFunctions-StartExecution",
    "StepFunctions-StartSyncExecution",
    "StepFunctions-StopExecution",
  ],
  IntegrationType: ["AWS", "HTTP", "MOCK", "HTTP_PROXY", "AWS_PROXY"],
  PassthroughBehavior: ["WHEN_NO_MATCH", "NEVER", "WHEN_NO_TEMPLATES"],
  PayloadFormatVersion: ["1.0", "2.0"],
} as const;

/** The values of `ConnectionType`. */
export type IntegrationConnectionType = (typeof values.ConnectionType)[number];

/** The values of `ContentHandlingStrategy`. */
export type IntegrationContentHandlingStrategy =
  (typeof values.ContentHandlingStrategy)[number];

/** The values of `IntegrationMethod`. */
export type IntegrationMethod = (typeof values.IntegrationMethod)[number];

/** The values of `IntegrationSubtype`. */
export type IntegrationSubtype = (typeof values.IntegrationSubtype)[number];

/** The values of `IntegrationType`. */
export type IntegrationType = (typeof values.IntegrationType)[number];

/** The values of `PassthroughBehavior`. */
export type IntegrationPassthroughBehavior =
  (typeof values.PassthroughBehavior)[number];

/** The values of `PayloadFormatVersion`. */
export type IntegrationPayloadFormatVersion =
  (typeof values.PayloadFormatVersion)[number];

/** The API Gateway v2 integration, with the fields of all of its calls. */
export type Integration = {
  ApiId: string;
  IntegrationId: string;
  ApiGatewayManaged?: boolean;
  ConnectionId?: string;
  ConnectionType?: IntegrationConnectionType;
  ContentHandlingStrategy?: IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationMethod?: IntegrationMethod;
  IntegrationResponseSelectionExpression?: string;
  IntegrationSubtype?: IntegrationSubtype;
  IntegrationType?: IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: IntegrationPassthroughBehavior;
  PayloadFormatVersion?: IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis?: number;
  TlsConfig?: { ServerNameToVerify?: string };
};
