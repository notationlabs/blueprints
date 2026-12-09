// Generated from route.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  AuthorizationType: ["NONE", "AWS_IAM", "CUSTOM", "JWT"],
} as const;

/** The values of `AuthorizationType`. */
export type RouteAuthorizationType = (typeof values.AuthorizationType)[number];

/** The API Gateway v2 route, with the fields of all of its calls. */
export type Route = {
  ApiId: string;
  RouteId: string;
  ApiGatewayManaged?: boolean;
  ApiKeyRequired?: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType?: RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteKey?: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};
