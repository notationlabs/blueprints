// Generated from authorizer.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  AuthorizerPayloadFormatVersion: ["1.0", "2.0"],
  AuthorizerType: ["REQUEST", "JWT"],
} as const;

/** The values of `AuthorizerPayloadFormatVersion`. */
export type AuthorizerPayloadFormatVersion =
  (typeof values.AuthorizerPayloadFormatVersion)[number];

/** The values of `AuthorizerType`. */
export type AuthorizerType = (typeof values.AuthorizerType)[number];

/** The API Gateway v2 authorizer, with the fields of all of its calls. */
export type Authorizer = {
  ApiId: string;
  AuthorizerId: string;
  AuthorizerCredentialsArn?: string;
  AuthorizerPayloadFormatVersion?: AuthorizerPayloadFormatVersion;
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType?: AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name?: string;
};
