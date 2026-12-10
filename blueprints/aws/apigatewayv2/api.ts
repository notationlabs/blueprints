// Generated from api.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  ApiKeySelectionExpression: [
    "$request.header.x-api-key",
    "$context.authorizer.usageIdentifierKey",
  ],
  IpAddressType: ["ipv4", "dualstack"],
  ProtocolType: ["WEBSOCKET", "HTTP"],
} as const;

/** The values of `ApiKeySelectionExpression`. */
export type ApiKeySelectionExpression =
  (typeof values.ApiKeySelectionExpression)[number];

/** The values of `IpAddressType`. */
export type ApiIpAddressType = (typeof values.IpAddressType)[number];

/** The values of `ProtocolType`. */
export type ApiProtocolType = (typeof values.ProtocolType)[number];

/** The API Gateway HTTP or WebSocket API, with the fields of all of its calls. */
export type Api = {
  ApiId: string;
  ApiEndpoint?: string;
  ApiGatewayManaged?: boolean;
  ApiKeySelectionExpression?: ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CreatedDate?: Date;
  Description?: string;
  DisableExecuteApiEndpoint?: boolean;
  DisableSchemaValidation?: boolean;
  ImportInfo?: Array<string>;
  IpAddressType?: ApiIpAddressType;
  Name?: string;
  ProtocolType?: ApiProtocolType;
  RouteSelectionExpression?: string;
  Tags?: Record<string, string>;
  Version?: string;
  Warnings?: Array<string>;
};
