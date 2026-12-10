// Generated from the blueprints of aws/apigatewayv2 by `pok generate`. Do not edit.

import {
  ApiGatewayV2Client,
  CreateApiCommand,
  GetApiCommand,
  UpdateApiCommand,
  DeleteApiCommand,
  GetApisCommand,
  DeleteCorsConfigurationCommand,
  TagResourceCommand,
  UntagResourceCommand,
  GetTagsCommand,
  CreateAuthorizerCommand,
  GetAuthorizerCommand,
  UpdateAuthorizerCommand,
  DeleteAuthorizerCommand,
  GetAuthorizersCommand,
  CreateIntegrationCommand,
  GetIntegrationCommand,
  UpdateIntegrationCommand,
  DeleteIntegrationCommand,
  GetIntegrationsCommand,
  CreateRouteCommand,
  GetRouteCommand,
  UpdateRouteCommand,
  DeleteRouteCommand,
  GetRoutesCommand,
  DeleteRouteRequestParameterCommand,
  CreateStageCommand,
  GetStageCommand,
  UpdateStageCommand,
  DeleteStageCommand,
  GetStagesCommand,
  DeleteAccessLogSettingsCommand,
  DeleteRouteSettingsCommand,
} from "@aws-sdk/client-apigatewayv2";
import type { ErrorEntry } from "@notation/blueprints-core";
import {
  AwsClient,
  type AwsClientOptions,
  sdkOptions,
  serviceMethod,
} from "./client.ts";
import type * as api from "./api.ts";
import type * as authorizer from "./authorizer.ts";
import type * as integration from "./integration.ts";
import type * as route from "./route.ts";
import type * as stage from "./stage.ts";

export * from "@notation/blueprints-core";
export {
  AwsError,
  AwsNotFoundError,
  AwsAlreadyExistsError,
  AwsPreconditionError,
  AwsUnavailableError,
  AwsQuotaExceededError,
  AwsInvalidInputError,
  AwsPermissionError,
  AwsNetworkError,
  AwsCancelledError,
  type AwsClientOptions,
  type CallOptions,
  type Credentials,
} from "./client.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  createApi: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid api key selection expression. Valid values are $request.header.x-api-key and $context.authorizer.usageIdentifierKey",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Cors is not supported for WEBSOCKET protocolType ",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "allow-credentials is not supported if 'allow-origin' is *",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Method {method} is not supported",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid API name specified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "API name must be under 700 bytes.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid protocol specified. Must be one of [HTTP, WEBSOCKET]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        'Route selection expression is currently limited to "${request.method} ${request.path}"',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid tag key. Tag keys cannot start with 'aws:' (case insensitive)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getApi: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateApi: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "HTTP APIs currently do not support an ApiKeySelectionExpression",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid api key selection expression. Valid values are $request.header.x-api-key and $context.authorizer.usageIdentifierKey",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Cors is not supported for WEBSOCKET protocolType ",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "allow-credentials is not supported if 'allow-origin' is *",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Method {method} is not supported",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "HTTP APIs currently do not support schema validation",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid API name specified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        'Route selection expression is currently limited to "${request.method} ${request.path}"',
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteApi: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getApis: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteCorsConfiguration: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  tagResource: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid tag key. Customers cannot set tag keys starting with aws: (case insensitive)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1]",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "1 validation error detected: Value '{tags}' at 'addedTags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256{rest}",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Resource was not found",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  untagResource: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Resource was not found",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getTags: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Resource was not found",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "permission", code: "AccessDeniedException", status: 403 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  createAuthorizer: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid role ARN",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "AuthorizerPayloadFormatVersion {Version} is not supported",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "AuthorizerPayloadFormatVersion can only be set for REQUEST authorizer.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "AuthorizerPayloadFormatVersion cannot be set for WEBSOCKET protocol Apis.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Authorizer result TTL outside allowable range. TTL must be between 0 and 3600 seconds.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Identity source must be set if authorizer caching is enabled (TTL is greater than 0)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Cache is not available for JWT authorizer. TTL must be set to 0 to disable cache.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "AuthorizerResultTtlInSeconds cannot be set for WEBSOCKET protocol Apis.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer type. Only JWT authorizer type is supported on HTTP protocol Apis.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer type. Only REQUEST authorizer type is supported on WEBSOCKET protocol Apis.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid Authorizer URI: {AuthorizerUri}. Authorizer URI should be a valid API Gateway ARN that represents a Lambda function invocation.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "EnableSimpleResponses can only be set for REQUEST authorizer.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        'EnableSimpleResponses can only be set for AuthorizerPayloadFormatVersion "2.0".',
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "EnableSimpleResponses cannot be set for WEBSOCKET protocol Apis.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid identity source expression: {IdentitySource}. The source must be a request header or request querystring.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid identity source expression: {IdentitySource}. The source must be a request header, request querystring, stage variable or context parameter",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid request identity source expression: {IdentitySource}. The sources must be separated by comma, and each source must be either a request parameter, matching 'route.request.querystring|header.[a-zA-Z0-9._-]+', or a stage variable, matching 'stageVariables.[a-zA-Z0-9._-]+', or a context parameter, matching 'context.[a-zA-Z0-9._-]+'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Audience list must have at least 1 item for JWT Authorizer",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid issuer: Issuer can not be empty for JWT Authorizer.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid issuer: Issuer is not a valid URL for JWT Authorizer",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Caught exception when connecting to {Issuer}/.well-known/openid-configuration for issuer {Issuer}. Please try again later. Error: Invalid issuer: {Issuer}. Issuer must have a valid discovery endpoint ended with '/.well-known/openid-configuration'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Authorizer name must be unique. Authorizer {Name} already exists in this RestApi.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Name cannot be an empty string",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Authorizer name must be <= 1024 characters in length and must match the character set: [a-zA-Z0-9._-]+",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid request input. CreateAuthorizer input is missing authorizer name.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message:
        "Maximum number of Authorizers for this API has been reached. Please contact AWS if you need additional Authorizers.",
    },
    {
      kind: "invalid input",
      code: "ConflictException",
      status: 409,
      message:
        "Unable to complete operation due to concurrent modification. Please try again later.",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getAuthorizer: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Authorizer identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateAuthorizer: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "AuthorizerPayloadFormatVersion {Version} is not supported",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "AuthorizerPayloadFormatVersion is a required parameter for REQUEST authorizer",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Identity source must be set if authorizer caching is enabled (TTL is greater than 0)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "EnableSimpleResponses can only be set for REQUEST authorizer.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Authorizer name must be unique. Authorizer {Name} already exists in this RestApi.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Authorizer identifier specified",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "BadRequestException",
      status: 400,
      message:
        "Maximum number of audiences has been reached. Please contact AWS support if you need additional audiences.",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteAuthorizer: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Authorizer identifier specified",
    },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message:
        "Cannot delete authorizer '{Name}', is referenced in route: {RouteKey}",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getAuthorizers: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal server error",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message:
        "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
      callMayHaveApplied: false,
    },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  createIntegration: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "INTERNET ConnectionType does not support connection ids.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Vpc link {ConnectionId} was not found in account {AccountId}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, a ContentHandlingStrategy is not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid role ARN",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid HttpMethod specified. Valid options are GET,PUT,POST,DELETE,PATCH,OPTIONS,HEAD,ANY",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Subtype can only be specified with AWS_PROXY Integrations.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Operation: {IntegrationSubtype} is not supported.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Operation: {IntegrationSubtype} requires enabling passthrough, or defining all of the following parameters in the parameter mapping: [{parameters}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, an API with a protocol type of HTTP may only be associated with proxy integrations (AWS_PROXY, HTTP_PROXY)",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid ARN specified in the request",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid HTTP endpoint specified for URI",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "URI should not be specified for AWS_PROXY Integrations with a defined Subtype.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "PayloadFormatVersion {PayloadFormatVersion} is not supported for integration of type HTTP_PROXY",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Unsupported PayloadFormatVersion: {PayloadFormatVersion}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [{errors}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, transformation templates are not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Status Code {code} is not valid.]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid Response Actioned Parameter destination specified: {key}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Response parameters are only supported for HTTP APIs.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, transformation templates are not supported for APIs with a protocol type of HTTP. Therefore, this applies to the associated TemplateSelectionExpression as well.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Timeout should be between 50 ms and 30000 ms",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Timeout should be between 50 ms and 29000 ms",
    },
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 403,
      message: "Cross-account pass role is not allowed.",
    },
    { kind: "unknown", code: "ConflictException", status: 409 },
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {AccountId}:{ApiId}",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getIntegration: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Integration identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateIntegration: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "INTERNET ConnectionType does not support connection ids.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Vpc link {ConnectionId} was not found in account {AccountId}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, a ContentHandlingStrategy is not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid role ARN",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid HttpMethod specified. Valid options are GET,PUT,POST,DELETE,PATCH,OPTIONS,HEAD,ANY",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Subtype can only be specified with AWS_PROXY Integrations.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Operation: {IntegrationSubtype} is not supported.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Operation: {IntegrationSubtype} requires enabling passthrough, or defining all of the following parameters in the parameter mapping: [{parameters}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, an API with a protocol type of HTTP may only be associated with proxy integrations (AWS_PROXY, HTTP_PROXY)",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid ARN specified in the request",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid HTTP endpoint specified for URI",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid integration URI specified",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "URI should not be specified for AWS_PROXY Integrations with a defined Subtype.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "PayloadFormatVersion {PayloadFormatVersion} is not supported for integration of type HTTP_PROXY",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Unsupported PayloadFormatVersion: {PayloadFormatVersion}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [{errors}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, transformation templates are not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Status Code {code} is not valid.]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid Response Actioned Parameter destination specified: {key}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Response parameters are only supported for HTTP APIs.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, transformation templates are not supported for APIs with a protocol type of HTTP. Therefore, this applies to the associated TemplateSelectionExpression as well.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Timeout should be between 50 ms and 30000 ms",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Timeout should be between 50 ms and 29000 ms",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Integration identifier specified",
    },
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 403,
      message: "Cross-account pass role is not allowed.",
    },
    { kind: "unknown", code: "ConflictException", status: 409 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteIntegration: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid Integration identifier specified",
    },
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message:
        "Cannot delete Integration because it is referenced by the following Routes with Ids: [{RouteIds}]",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getIntegrations: [
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    {
      kind: "unknown",
      code: "InternalServerException",
      status: 500,
      message: "Internal server error",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  createRoute: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "ApiKeyRequired is not currently supported for HTTP APIs. Please set ApiKeyRequired to false for route null",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid Route authorization type specified. Authorization Scopes are only valid for COGNITO_USER_POOLS and JWT authorization types",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, JWT authorization type is restricted to APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, authorization is restricted to the $connect route only",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer ID specified. Setting the authorization type to JWT requires a valid JWT authorizer.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer ID specified. Setting the authorization type to CUSTOM or COGNITO_USER_POOLS requires a valid authorizer.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, model selection expressions are not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "A model selection expression is empty, yet request models were provided. Please nullify both or provide at least a model selection expression",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid model identifier specified: {model}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Request parameters are only supported for the $connect route in WEBSOCKET APIs",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid mapping expression specified: {key}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        'The provided route key is not formatted properly for HTTP protocol. Format should be "[HTTP METHOD] /[RESOURCE PATH]" or "$default"',
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "One or more path parts appear to be invalid. Parts are validated against this regular expression: ^(\\{[\\w.:-]+\\+?\\}|[a-zA-Z0-9.:_-]+)$",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Part of the given route key path is empty",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Route key's path should not reuse the same variable {variable}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Greedy variables may only be in last position of route key",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The provided route key is not formatted properly",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, a route response selection expression is not necessary for APIs with  a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, only $default is supported as a route response selection expression. The creation of the RouteResponse with a key of $default will indicate to API Gateway that this Route is intended to handle two-way communication.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Unexpected or malformed target in route null. Correct format should be integrations/<integration_id>.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Unable to find route target of type integrations with ID {IntegrationId}",
    },
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 409,
      message: "Route with key {RouteKey} already exists for this API",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message: "Maximum number of Scopes for this route has been reached.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getRoute: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid route identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateRoute: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "ApiKeyRequired is not currently supported for HTTP APIs. Please set ApiKeyRequired to false for route null",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid Route authorization type specified. Authorization Scopes are only valid for COGNITO_USER_POOLS and JWT authorization types",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, JWT authorization type is restricted to APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, authorization is restricted to the $connect route only",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer ID specified. Setting the authorization type to JWT requires a valid JWT authorizer.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid authorizer ID specified. Setting the authorization type to CUSTOM or COGNITO_USER_POOLS requires a valid authorizer.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Unable to update route. Authorizer type is invalid or null.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, model selection expressions are not supported for APIs with a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "A model selection expression is empty, yet request models were provided. Please nullify both or provide at least a model selection expression",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Request parameters are only supported for the $connect route in WEBSOCKET APIs",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid mapping expression specified: {key}]",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        'The provided route key is not formatted properly for HTTP protocol. Format should be "[HTTP METHOD] /[RESOURCE PATH]" or "$default"',
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "One or more path parts appear to be invalid. Parts are validated against this regular expression: ^(\\{[\\w.:-]+\\+?\\}|[a-zA-Z0-9.:_-]+)$",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Part of the given route key path is empty",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Route key's path should not reuse the same variable {variable}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Greedy variables may only be in last position of route key",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The provided route key is not formatted properly",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, a route response selection expression is not necessary for APIs with  a protocol type of HTTP",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, only $default is supported as a route response selection expression. The creation of the RouteResponse with a key of $default will indicate to API Gateway that this Route is intended to handle two-way communication.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Unexpected or malformed target in route null. Correct format should be integrations/<integration_id>.",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Integration with ID {IntegrationId} does not exist",
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid route identifier specified",
    },
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 409,
      message: "Route with key {RouteKey} already exists for this API",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message: "Maximum number of Scopes for this route has been reached.",
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteRoute: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid route identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getRoutes: [
    { kind: "invalid input", code: "BadRequestException", status: 400 },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteRouteRequestParameter: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid route identifier specified",
    },
    {
      kind: "refused",
      code: "NotFoundException",
      status: 404,
      message: "Invalid request parameter specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  createStage: [
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {AccountId}:{ApiId}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Stage name only allows a-zA-Z0-9_",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Stage name must be under 1024 characters",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Access Log value missing. Expected destinationArn and format.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid ARN specified in the request. ARNs must start with 'arn:': {DestinationArn}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message:
        "Cannot enable logging. LogDestination: {logGroupName} does not exist {details}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "The following errors are found in Access Log Format: Access Log format must include either $context.requestId or $context.extendedRequestId : '{Format}'",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "The following errors are found in Access Log Format: Access log format must be less than or equal to 3000 characters",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Client Certificates are currently not supported for APIs with a protocol type of HTTP",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid client certificate id specified",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Execution logs are not supported on protocolType HTTP",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Invalid throttling setting",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Deployment id does not exist",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid stage variable name: {name}.  Please use names with only word characters.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "The stage variable key '{name}' is too long.  The maximum length is 64.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "The stage variable value '{value}' is too long.  The maximum length is 512.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid stage variable value: {value}.  Please use values with alphanumeric characters and the symbols ' ', -', '.', '_', ':', '/', '?', '&', '=', and ','.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Too many stage variables defined.  Limit is 100.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Invalid tag key. Customers cannot set tag keys starting with aws: (case insensitive)",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "already exists",
      code: "ConflictException",
      status: 409,
      message: "Stage already exists",
      callMayHaveApplied: false,
    },
    {
      kind: "quota",
      code: "ConflictException",
      status: 429,
      message:
        "Maximum number of Stages for this API has been reached.  Please contact AWS if you need additional Stages.",
    },
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message:
        "Unable to find Route by key {RouteKey} within the provided RouteSettings",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getStage: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid stage identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  updateStage: [
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message:
        "Cannot enable logging. LogDestination: {logGroupName} does not exist {details}",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "Too many stage variables defined.  Limit is 100.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid stage identifier specified",
    },
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    {
      kind: "refused",
      code: "BadRequestException",
      status: 400,
      message:
        "Deployment ID cannot be set on this stage {AccountId}:{ApiId} because AutoDeploy is enabled.",
    },
    { kind: "unknown", code: "ConflictException", status: 409 },
    {
      kind: "invalid input",
      code: "NotFoundException",
      status: 404,
      message:
        "Unable to find Route by key {RouteKey} within the provided RouteSettings",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteStage: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid stage identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  getStages: [
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      callMayHaveApplied: false,
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteAccessLogSettings: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid stage identifier specified",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
  deleteRouteSettings: [
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Invalid stage identifier specified",
    },
    {
      kind: "refused",
      code: "NotFoundException",
      status: 404,
      message:
        "The settings for the Route with key '{RouteKey}' does not exist",
    },
    { kind: "not found", code: "NotFoundException", status: 404 },
    { kind: "retry", code: "TooManyRequestsException", status: 429 },
  ],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `createApi`. */
export type CreateApiInput = {
  ApiKeySelectionExpression?: api.ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CredentialsArn?: string;
  Description?: string;
  DisableSchemaValidation?: boolean;
  DisableExecuteApiEndpoint?: boolean;
  IpAddressType?: api.ApiIpAddressType;
  Name: string;
  ProtocolType: api.ApiProtocolType;
  RouteKey?: string;
  RouteSelectionExpression?: string;
  Tags?: Record<string, string>;
  Target?: string;
  Version?: string;
};

/** What the method `createApi` returns. */
export type CreateApiOutput = {
  ApiEndpoint: string;
  ApiGatewayManaged?: boolean;
  ApiId: string;
  ApiKeySelectionExpression: api.ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CreatedDate: Date;
  Description?: string;
  DisableExecuteApiEndpoint: boolean;
  ImportInfo?: Array<string>;
  IpAddressType: api.ApiIpAddressType;
  Name: string;
  ProtocolType: api.ApiProtocolType;
  RouteSelectionExpression: string;
  Tags: Record<string, string>;
  Version?: string;
  Warnings?: Array<string>;
};

/** The input of the method `getApi`. */
export type GetApiInput = { ApiId: string };

/** What the method `getApi` returns. */
export type GetApiOutput = {
  ApiEndpoint: string;
  ApiGatewayManaged?: boolean;
  ApiId: string;
  ApiKeySelectionExpression: api.ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CreatedDate: Date;
  Description?: string;
  DisableExecuteApiEndpoint: boolean;
  ImportInfo?: Array<string>;
  IpAddressType: api.ApiIpAddressType;
  Name: string;
  ProtocolType: api.ApiProtocolType;
  RouteSelectionExpression: string;
  Tags: Record<string, string>;
  Version?: string;
  Warnings?: Array<string>;
};

/** The input of the method `updateApi`. */
export type UpdateApiInput = {
  ApiId: string;
  ApiKeySelectionExpression?: api.ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CredentialsArn?: string;
  Description?: string;
  DisableSchemaValidation?: boolean;
  DisableExecuteApiEndpoint?: boolean;
  IpAddressType?: api.ApiIpAddressType;
  Name?: string;
  RouteKey?: string;
  RouteSelectionExpression?: string;
  Target?: string;
  Version?: string;
};

/** What the method `updateApi` returns. */
export type UpdateApiOutput = {
  ApiEndpoint: string;
  ApiGatewayManaged?: boolean;
  ApiId: string;
  ApiKeySelectionExpression: api.ApiKeySelectionExpression;
  CorsConfiguration?: {
    AllowCredentials?: boolean;
    AllowHeaders?: Array<string>;
    AllowMethods?: Array<string>;
    AllowOrigins?: Array<string>;
    ExposeHeaders?: Array<string>;
    MaxAge?: number;
  };
  CreatedDate: Date;
  Description?: string;
  DisableExecuteApiEndpoint: boolean;
  ImportInfo?: Array<string>;
  IpAddressType: api.ApiIpAddressType;
  Name: string;
  ProtocolType: api.ApiProtocolType;
  RouteSelectionExpression: string;
  Tags: Record<string, string>;
  Version?: string;
  Warnings?: Array<string>;
};

/** The input of the method `deleteApi`. */
export type DeleteApiInput = { ApiId: string };

/** What the method `deleteApi` returns. */
export type DeleteApiOutput = {};

/** The input of the method `getApis`. */
export type GetApisInput = { MaxResults?: string; NextToken?: string };

/** What the method `getApis` returns. */
export type GetApisOutput = {
  Items: Array<{
    ApiEndpoint: string;
    ApiGatewayManaged?: boolean;
    ApiId: string;
    ApiKeySelectionExpression: api.ApiKeySelectionExpression;
    CorsConfiguration?: {
      AllowCredentials?: boolean;
      AllowHeaders?: Array<string>;
      AllowMethods?: Array<string>;
      AllowOrigins?: Array<string>;
      ExposeHeaders?: Array<string>;
      MaxAge?: number;
    };
    CreatedDate: Date;
    Description?: string;
    DisableExecuteApiEndpoint: boolean;
    ImportInfo?: Array<string>;
    IpAddressType: api.ApiIpAddressType;
    Name: string;
    ProtocolType: api.ApiProtocolType;
    RouteSelectionExpression: string;
    Tags: Record<string, string>;
    Version?: string;
    Warnings?: Array<string>;
  }>;
  NextToken?: string;
};

/** The input of the method `deleteCorsConfiguration`. */
export type DeleteCorsConfigurationInput = { ApiId: string };

/** What the method `deleteCorsConfiguration` returns. */
export type DeleteCorsConfigurationOutput = {};

/** The input of the method `tagResource`. */
export type TagResourceInput = {
  ResourceArn: string;
  Tags?: Record<string, string>;
};

/** What the method `tagResource` returns. */
export type TagResourceOutput = {};

/** The input of the method `untagResource`. */
export type UntagResourceInput = {
  ResourceArn: string;
  TagKeys: Array<string>;
};

/** What the method `untagResource` returns. */
export type UntagResourceOutput = {};

/** The input of the method `getTags`. */
export type GetTagsInput = { ResourceArn: string };

/** What the method `getTags` returns. */
export type GetTagsOutput = { Tags: Record<string, string> };

/** The input of the method `createAuthorizer`. */
export type CreateAuthorizerInput = {
  ApiId: string;
  AuthorizerCredentialsArn?: string;
  AuthorizerPayloadFormatVersion?: authorizer.AuthorizerPayloadFormatVersion;
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType: authorizer.AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name: string;
};

/** What the method `createAuthorizer` returns. */
export type CreateAuthorizerOutput = {
  AuthorizerCredentialsArn?: string;
  AuthorizerId: string;
  AuthorizerPayloadFormatVersion?: authorizer.AuthorizerPayloadFormatVersion;
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType: authorizer.AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name: string;
};

/** The input of the method `getAuthorizer`. */
export type GetAuthorizerInput = { ApiId: string; AuthorizerId: string };

/** What the method `getAuthorizer` returns. */
export type GetAuthorizerOutput = {
  AuthorizerCredentialsArn?: string;
  AuthorizerId: string;
  AuthorizerPayloadFormatVersion?: authorizer.AuthorizerPayloadFormatVersion;
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType: authorizer.AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name: string;
};

/** The input of the method `updateAuthorizer`. */
export type UpdateAuthorizerInput = {
  ApiId: string;
  AuthorizerCredentialsArn?: string;
  AuthorizerId: string;
  AuthorizerPayloadFormatVersion?:
    authorizer.AuthorizerPayloadFormatVersion | "";
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType?: authorizer.AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name?: string;
};

/** What the method `updateAuthorizer` returns. */
export type UpdateAuthorizerOutput = {
  AuthorizerCredentialsArn?: string;
  AuthorizerId: string;
  AuthorizerPayloadFormatVersion?: authorizer.AuthorizerPayloadFormatVersion;
  AuthorizerResultTtlInSeconds?: number;
  AuthorizerType: authorizer.AuthorizerType;
  AuthorizerUri?: string;
  EnableSimpleResponses?: boolean;
  IdentitySource?: Array<string>;
  IdentityValidationExpression?: string;
  JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
  Name: string;
};

/** The input of the method `deleteAuthorizer`. */
export type DeleteAuthorizerInput = { ApiId: string; AuthorizerId: string };

/** What the method `deleteAuthorizer` returns. */
export type DeleteAuthorizerOutput = {};

/** The input of the method `getAuthorizers`. */
export type GetAuthorizersInput = {
  ApiId: string;
  MaxResults?: string;
  NextToken?: string;
};

/** What the method `getAuthorizers` returns. */
export type GetAuthorizersOutput = {
  Items: Array<{
    AuthorizerCredentialsArn?: string;
    AuthorizerId: string;
    AuthorizerPayloadFormatVersion?: authorizer.AuthorizerPayloadFormatVersion;
    AuthorizerResultTtlInSeconds?: number;
    AuthorizerType: authorizer.AuthorizerType;
    AuthorizerUri?: string;
    EnableSimpleResponses?: boolean;
    IdentitySource?: Array<string>;
    IdentityValidationExpression?: string;
    JwtConfiguration?: { Audience?: Array<string>; Issuer?: string };
    Name: string;
  }>;
  NextToken?: string;
};

/** The input of the method `createIntegration`. */
export type CreateIntegrationInput = {
  ApiId: string;
  ConnectionId?: string;
  ConnectionType?: integration.IntegrationConnectionType;
  ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationMethod?: integration.IntegrationMethod;
  IntegrationSubtype?: integration.IntegrationSubtype;
  IntegrationType: integration.IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
  PayloadFormatVersion?: integration.IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis?: number;
  TlsConfig?: { ServerNameToVerify?: string };
};

/** What the method `createIntegration` returns. */
export type CreateIntegrationOutput = {
  ApiGatewayManaged?: boolean;
  ConnectionId?: string;
  ConnectionType: integration.IntegrationConnectionType;
  ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationId: string;
  IntegrationMethod?: integration.IntegrationMethod;
  IntegrationResponseSelectionExpression?: string;
  IntegrationSubtype?: integration.IntegrationSubtype;
  IntegrationType: integration.IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
  PayloadFormatVersion: integration.IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis: number;
  TlsConfig?: { ServerNameToVerify?: string };
};

/** The input of the method `getIntegration`. */
export type GetIntegrationInput = { ApiId: string; IntegrationId: string };

/** What the method `getIntegration` returns. */
export type GetIntegrationOutput = {
  ApiGatewayManaged?: boolean;
  ConnectionId?: string;
  ConnectionType: integration.IntegrationConnectionType;
  ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationId: string;
  IntegrationMethod?: integration.IntegrationMethod;
  IntegrationResponseSelectionExpression?: string;
  IntegrationSubtype?: integration.IntegrationSubtype;
  IntegrationType: integration.IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
  PayloadFormatVersion: integration.IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis: number;
  TlsConfig?: { ServerNameToVerify?: string };
};

/** The input of the method `updateIntegration`. */
export type UpdateIntegrationInput = {
  ApiId: string;
  ConnectionId?: string;
  ConnectionType?: integration.IntegrationConnectionType;
  ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationId: string;
  IntegrationMethod?: integration.IntegrationMethod;
  IntegrationSubtype?: integration.IntegrationSubtype;
  IntegrationType?: integration.IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
  PayloadFormatVersion?: integration.IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis?: number;
  TlsConfig?: { ServerNameToVerify?: string };
};

/** What the method `updateIntegration` returns. */
export type UpdateIntegrationOutput = {
  ApiGatewayManaged?: boolean;
  ConnectionId?: string;
  ConnectionType: integration.IntegrationConnectionType;
  ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
  CredentialsArn?: string;
  Description?: string;
  IntegrationId: string;
  IntegrationMethod?: integration.IntegrationMethod;
  IntegrationResponseSelectionExpression?: string;
  IntegrationSubtype?: integration.IntegrationSubtype;
  IntegrationType: integration.IntegrationType;
  IntegrationUri?: string;
  PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
  PayloadFormatVersion: integration.IntegrationPayloadFormatVersion;
  RequestParameters?: Record<string, string>;
  RequestTemplates?: Record<string, string>;
  ResponseParameters?: Record<string, Record<string, string>>;
  TemplateSelectionExpression?: string;
  TimeoutInMillis: number;
  TlsConfig?: { ServerNameToVerify?: string };
};

/** The input of the method `deleteIntegration`. */
export type DeleteIntegrationInput = { ApiId: string; IntegrationId: string };

/** What the method `deleteIntegration` returns. */
export type DeleteIntegrationOutput = {};

/** The input of the method `getIntegrations`. */
export type GetIntegrationsInput = {
  ApiId: string;
  MaxResults?: string;
  NextToken?: string;
};

/** What the method `getIntegrations` returns. */
export type GetIntegrationsOutput = {
  Items: Array<{
    ApiGatewayManaged?: boolean;
    ConnectionId?: string;
    ConnectionType: integration.IntegrationConnectionType;
    ContentHandlingStrategy?: integration.IntegrationContentHandlingStrategy;
    CredentialsArn?: string;
    Description?: string;
    IntegrationId: string;
    IntegrationMethod?: integration.IntegrationMethod;
    IntegrationResponseSelectionExpression?: string;
    IntegrationSubtype?: integration.IntegrationSubtype;
    IntegrationType: integration.IntegrationType;
    IntegrationUri?: string;
    PassthroughBehavior?: integration.IntegrationPassthroughBehavior;
    PayloadFormatVersion: integration.IntegrationPayloadFormatVersion;
    RequestParameters?: Record<string, string>;
    RequestTemplates?: Record<string, string>;
    TemplateSelectionExpression?: string;
    TimeoutInMillis: number;
    TlsConfig?: { ServerNameToVerify?: string };
  }>;
  NextToken?: string;
};

/** The input of the method `createRoute`. */
export type CreateRouteInput = {
  ApiId: string;
  ApiKeyRequired?: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType?: route.RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteKey: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};

/** What the method `createRoute` returns. */
export type CreateRouteOutput = {
  ApiGatewayManaged?: boolean;
  ApiKeyRequired: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType: route.RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteId: string;
  RouteKey: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};

/** The input of the method `getRoute`. */
export type GetRouteInput = { ApiId: string; RouteId: string };

/** What the method `getRoute` returns. */
export type GetRouteOutput = {
  ApiGatewayManaged?: boolean;
  ApiKeyRequired: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType: route.RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteId: string;
  RouteKey: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};

/** The input of the method `updateRoute`. */
export type UpdateRouteInput = {
  ApiId: string;
  RouteId: string;
  ApiKeyRequired?: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType?: route.RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteKey?: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};

/** What the method `updateRoute` returns. */
export type UpdateRouteOutput = {
  ApiGatewayManaged?: boolean;
  ApiKeyRequired: boolean;
  AuthorizationScopes?: Array<string>;
  AuthorizationType: route.RouteAuthorizationType;
  AuthorizerId?: string;
  ModelSelectionExpression?: string;
  OperationName?: string;
  RequestModels?: Record<string, string>;
  RequestParameters?: Record<string, { Required?: boolean }>;
  RouteId: string;
  RouteKey: string;
  RouteResponseSelectionExpression?: string;
  Target?: string;
};

/** The input of the method `deleteRoute`. */
export type DeleteRouteInput = { ApiId: string; RouteId: string };

/** What the method `deleteRoute` returns. */
export type DeleteRouteOutput = {};

/** The input of the method `getRoutes`. */
export type GetRoutesInput = {
  ApiId: string;
  MaxResults?: string;
  NextToken?: string;
};

/** What the method `getRoutes` returns. */
export type GetRoutesOutput = {
  Items: Array<{
    ApiGatewayManaged?: boolean;
    ApiKeyRequired: boolean;
    AuthorizationScopes?: Array<string>;
    AuthorizationType: route.RouteAuthorizationType;
    AuthorizerId?: string;
    ModelSelectionExpression?: string;
    OperationName?: string;
    RequestModels?: Record<string, string>;
    RequestParameters?: Record<string, { Required?: boolean }>;
    RouteId: string;
    RouteKey: string;
    RouteResponseSelectionExpression?: string;
    Target?: string;
  }>;
  NextToken?: string;
};

/** The input of the method `deleteRouteRequestParameter`. */
export type DeleteRouteRequestParameterInput = {
  ApiId: string;
  RouteId: string;
  RequestParameterKey: string;
};

/** What the method `deleteRouteRequestParameter` returns. */
export type DeleteRouteRequestParameterOutput = {};

/** The input of the method `createStage`. */
export type CreateStageInput = {
  AccessLogSettings?: { DestinationArn: string; Format: string };
  ApiId: string;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  DefaultRouteSettings?: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled?: boolean;
    LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  RouteSettings?: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit?: number;
      ThrottlingRateLimit?: number;
    }
  >;
  StageName: string;
  StageVariables?: Record<string, string>;
  Tags?: Record<string, string>;
};

/** What the method `createStage` returns. */
export type CreateStageOutput = {
  AccessLogSettings?: { DestinationArn?: string; Format?: string };
  ApiGatewayManaged?: boolean;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  CreatedDate: Date;
  DefaultRouteSettings: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled: boolean;
    LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  LastDeploymentStatusMessage?: string;
  LastUpdatedDate: Date;
  RouteSettings: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit: number;
      ThrottlingRateLimit: number;
    }
  >;
  StageName: string;
  StageVariables: Record<string, string>;
  Tags: Record<string, string>;
};

/** The input of the method `getStage`. */
export type GetStageInput = { ApiId: string; StageName: string };

/** What the method `getStage` returns. */
export type GetStageOutput = {
  AccessLogSettings?: { DestinationArn?: string; Format?: string };
  ApiGatewayManaged?: boolean;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  CreatedDate: Date;
  DefaultRouteSettings: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled: boolean;
    LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  LastDeploymentStatusMessage?: string;
  LastUpdatedDate: Date;
  RouteSettings: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit: number;
      ThrottlingRateLimit: number;
    }
  >;
  StageName: string;
  StageVariables: Record<string, string>;
  Tags: Record<string, string>;
};

/** The input of the method `updateStage`. */
export type UpdateStageInput = {
  AccessLogSettings?: { DestinationArn?: string; Format?: string };
  ApiId: string;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  DefaultRouteSettings?: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled?: boolean;
    LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  RouteSettings?: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit?: number;
      ThrottlingRateLimit?: number;
    }
  >;
  StageName: string;
  StageVariables?: Record<string, string>;
};

/** What the method `updateStage` returns. */
export type UpdateStageOutput = {
  AccessLogSettings?: { DestinationArn?: string; Format?: string };
  ApiGatewayManaged?: boolean;
  AutoDeploy?: boolean;
  ClientCertificateId?: string;
  CreatedDate: Date;
  DefaultRouteSettings: {
    DataTraceEnabled?: boolean;
    DetailedMetricsEnabled: boolean;
    LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
    ThrottlingBurstLimit?: number;
    ThrottlingRateLimit?: number;
  };
  DeploymentId?: string;
  Description?: string;
  LastDeploymentStatusMessage?: string;
  LastUpdatedDate: Date;
  RouteSettings: Record<
    string,
    {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled?: boolean;
      LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
      ThrottlingBurstLimit: number;
      ThrottlingRateLimit: number;
    }
  >;
  StageName: string;
  StageVariables: Record<string, string>;
  Tags: Record<string, string>;
};

/** The input of the method `deleteStage`. */
export type DeleteStageInput = { ApiId: string; StageName: string };

/** What the method `deleteStage` returns. */
export type DeleteStageOutput = {};

/** The input of the method `getStages`. */
export type GetStagesInput = {
  ApiId: string;
  MaxResults?: string;
  NextToken?: string;
};

/** What the method `getStages` returns. */
export type GetStagesOutput = {
  Items: Array<{
    AccessLogSettings?: { DestinationArn?: string; Format?: string };
    ApiGatewayManaged?: boolean;
    AutoDeploy?: boolean;
    ClientCertificateId?: string;
    CreatedDate: Date;
    DefaultRouteSettings: {
      DataTraceEnabled?: boolean;
      DetailedMetricsEnabled: boolean;
      LoggingLevel?: stage.StageDefaultRouteSettingsLoggingLevel;
      ThrottlingBurstLimit?: number;
      ThrottlingRateLimit?: number;
    };
    DeploymentId?: string;
    Description?: string;
    LastDeploymentStatusMessage?: string;
    LastUpdatedDate: Date;
    RouteSettings: Record<
      string,
      {
        DataTraceEnabled?: boolean;
        DetailedMetricsEnabled?: boolean;
        LoggingLevel?: stage.StageRouteSettingsLoggingLevel;
        ThrottlingBurstLimit: number;
        ThrottlingRateLimit: number;
      }
    >;
    StageName: string;
    StageVariables: Record<string, string>;
    Tags: Record<string, string>;
  }>;
  NextToken?: string;
};

/** The input of the method `deleteAccessLogSettings`. */
export type DeleteAccessLogSettingsInput = { ApiId: string; StageName: string };

/** What the method `deleteAccessLogSettings` returns. */
export type DeleteAccessLogSettingsOutput = {};

/** The input of the method `deleteRouteSettings`. */
export type DeleteRouteSettingsInput = {
  ApiId: string;
  RouteKey: string;
  StageName: string;
};

/** What the method `deleteRouteSettings` returns. */
export type DeleteRouteSettingsOutput = {};

/**
 * Builds the `ResourceArn` of the API Gateway HTTP or WebSocket API,
 * which TagResource, UntagResource and GetTags take:
 * `arn:aws:apigateway:{region}::/apis/{ApiId}`.
 */
export function apiArn(values: { region: string; ApiId: string }): string {
  return `arn:aws:apigateway:${values.region}::/apis/${values.ApiId}`;
}

/**
 * Builds the `ResourceArn` of the API Gateway v2 stage,
 * which TagResource, UntagResource and GetTags take:
 * `arn:aws:apigateway:{region}::/apis/{ApiId}/stages/{StageName}`.
 */
export function stageArn(values: {
  region: string;
  ApiId: string;
  StageName: string;
}): string {
  return `arn:aws:apigateway:${values.region}::/apis/${values.ApiId}/stages/${values.StageName}`;
}

const method = serviceMethod("apigatewayv2");

/**
 * A client of AWS API Gateway V2, such as `new APIGatewayV2({ region })`. It sends each
 * call with the AWS SDK v3's `ApiGatewayV2Client`. A method returns the SDK's
 * response as it is, so it also has the SDK's `$metadata`, which its type
 * leaves out. A failed call throws its own `AwsError`, of the class of
 * the kind of the call's blueprint error that it matched, such as
 * `AwsNotFoundError`, or an `AwsNetworkError` when no answer arrived.
 * The error has the SDK's error as its `cause`, the blueprint error,
 * which `matchError` reads, and the details of the call, which
 * `errorMetadata` reads. A call that its signal stops throws an
 * `AwsCancelledError`. A call without credentials throws the error of
 * the client's credentials function, or the SDK's own when it finds none,
 * as it is.
 */
export class APIGatewayV2 extends AwsClient {
  constructor(options: AwsClientOptions = {}) {
    super(new ApiGatewayV2Client(sdkOptions(options)), options);
  }

  /** `CreateApi` */
  readonly createApi = method<
    CreateApiInput,
    CreateApiOutput,
    Errors<"createApi">
  >(
    this,
    "CreateApi",
    errors.createApi,
    (input) =>
      new CreateApiCommand({ RouteSelectionExpression: undefined, ...input }),
  );

  /** `GetApi` */
  readonly getApi = method<GetApiInput, GetApiOutput, Errors<"getApi">>(
    this,
    "GetApi",
    errors.getApi,
    (input) => new GetApiCommand(input),
  );

  /** `UpdateApi` */
  readonly updateApi = method<
    UpdateApiInput,
    UpdateApiOutput,
    Errors<"updateApi">
  >(
    this,
    "UpdateApi",
    errors.updateApi,
    (input) =>
      new UpdateApiCommand({ RouteSelectionExpression: undefined, ...input }),
  );

  /** `DeleteApi` */
  readonly deleteApi = method<
    DeleteApiInput,
    DeleteApiOutput,
    Errors<"deleteApi">
  >(
    this,
    "DeleteApi",
    errors.deleteApi,
    (input) => new DeleteApiCommand(input),
  );

  /** `GetApis` */
  readonly getApis = method<GetApisInput, GetApisOutput, Errors<"getApis">>(
    this,
    "GetApis",
    errors.getApis,
    (input) => new GetApisCommand(input),
  );

  /** `DeleteCorsConfiguration` */
  readonly deleteCorsConfiguration = method<
    DeleteCorsConfigurationInput,
    DeleteCorsConfigurationOutput,
    Errors<"deleteCorsConfiguration">
  >(
    this,
    "DeleteCorsConfiguration",
    errors.deleteCorsConfiguration,
    (input) => new DeleteCorsConfigurationCommand(input),
  );

  /** `TagResource` */
  readonly tagResource = method<
    TagResourceInput,
    TagResourceOutput,
    Errors<"tagResource">
  >(
    this,
    "TagResource",
    errors.tagResource,
    (input) => new TagResourceCommand(input),
  );

  /** `UntagResource` */
  readonly untagResource = method<
    UntagResourceInput,
    UntagResourceOutput,
    Errors<"untagResource">
  >(
    this,
    "UntagResource",
    errors.untagResource,
    (input) => new UntagResourceCommand(input),
  );

  /** `GetTags` */
  readonly getTags = method<GetTagsInput, GetTagsOutput, Errors<"getTags">>(
    this,
    "GetTags",
    errors.getTags,
    (input) => new GetTagsCommand(input),
  );

  /** `CreateAuthorizer` */
  readonly createAuthorizer = method<
    CreateAuthorizerInput,
    CreateAuthorizerOutput,
    Errors<"createAuthorizer">
  >(
    this,
    "CreateAuthorizer",
    errors.createAuthorizer,
    (input) =>
      new CreateAuthorizerCommand({
        AuthorizerPayloadFormatVersion: undefined,
        AuthorizerUri: undefined,
        IdentitySource: undefined,
        JwtConfiguration: undefined,
        ...input,
      }),
  );

  /** `GetAuthorizer` */
  readonly getAuthorizer = method<
    GetAuthorizerInput,
    GetAuthorizerOutput,
    Errors<"getAuthorizer">
  >(
    this,
    "GetAuthorizer",
    errors.getAuthorizer,
    (input) => new GetAuthorizerCommand(input),
  );

  /** `UpdateAuthorizer` */
  readonly updateAuthorizer = method<
    UpdateAuthorizerInput,
    UpdateAuthorizerOutput,
    Errors<"updateAuthorizer">
  >(
    this,
    "UpdateAuthorizer",
    errors.updateAuthorizer,
    (input) =>
      new UpdateAuthorizerCommand({
        AuthorizerPayloadFormatVersion: undefined,
        AuthorizerUri: undefined,
        IdentitySource: undefined,
        JwtConfiguration: undefined,
        ...input,
      }),
  );

  /** `DeleteAuthorizer` */
  readonly deleteAuthorizer = method<
    DeleteAuthorizerInput,
    DeleteAuthorizerOutput,
    Errors<"deleteAuthorizer">
  >(
    this,
    "DeleteAuthorizer",
    errors.deleteAuthorizer,
    (input) => new DeleteAuthorizerCommand(input),
  );

  /** `GetAuthorizers` */
  readonly getAuthorizers = method<
    GetAuthorizersInput,
    GetAuthorizersOutput,
    Errors<"getAuthorizers">
  >(
    this,
    "GetAuthorizers",
    errors.getAuthorizers,
    (input) => new GetAuthorizersCommand(input),
  );

  /** `CreateIntegration` */
  readonly createIntegration = method<
    CreateIntegrationInput,
    CreateIntegrationOutput,
    Errors<"createIntegration">
  >(
    this,
    "CreateIntegration",
    errors.createIntegration,
    (input) =>
      new CreateIntegrationCommand({
        ConnectionId: undefined,
        CredentialsArn: undefined,
        IntegrationMethod: undefined,
        ...input,
      }),
  );

  /** `GetIntegration` */
  readonly getIntegration = method<
    GetIntegrationInput,
    GetIntegrationOutput,
    Errors<"getIntegration">
  >(
    this,
    "GetIntegration",
    errors.getIntegration,
    (input) => new GetIntegrationCommand(input),
  );

  /** `UpdateIntegration` */
  readonly updateIntegration = method<
    UpdateIntegrationInput,
    UpdateIntegrationOutput,
    Errors<"updateIntegration">
  >(
    this,
    "UpdateIntegration",
    errors.updateIntegration,
    (input) =>
      new UpdateIntegrationCommand({
        ConnectionId: undefined,
        CredentialsArn: undefined,
        IntegrationMethod: undefined,
        ...input,
      }),
  );

  /** `DeleteIntegration` */
  readonly deleteIntegration = method<
    DeleteIntegrationInput,
    DeleteIntegrationOutput,
    Errors<"deleteIntegration">
  >(
    this,
    "DeleteIntegration",
    errors.deleteIntegration,
    (input) => new DeleteIntegrationCommand(input),
  );

  /** `GetIntegrations` */
  readonly getIntegrations = method<
    GetIntegrationsInput,
    GetIntegrationsOutput,
    Errors<"getIntegrations">
  >(
    this,
    "GetIntegrations",
    errors.getIntegrations,
    (input) => new GetIntegrationsCommand(input),
  );

  /** `CreateRoute` */
  readonly createRoute = method<
    CreateRouteInput,
    CreateRouteOutput,
    Errors<"createRoute">
  >(
    this,
    "CreateRoute",
    errors.createRoute,
    (input) => new CreateRouteCommand({ AuthorizerId: undefined, ...input }),
  );

  /** `GetRoute` */
  readonly getRoute = method<GetRouteInput, GetRouteOutput, Errors<"getRoute">>(
    this,
    "GetRoute",
    errors.getRoute,
    (input) => new GetRouteCommand(input),
  );

  /** `UpdateRoute` */
  readonly updateRoute = method<
    UpdateRouteInput,
    UpdateRouteOutput,
    Errors<"updateRoute">
  >(
    this,
    "UpdateRoute",
    errors.updateRoute,
    (input) => new UpdateRouteCommand({ AuthorizerId: undefined, ...input }),
  );

  /** `DeleteRoute` */
  readonly deleteRoute = method<
    DeleteRouteInput,
    DeleteRouteOutput,
    Errors<"deleteRoute">
  >(
    this,
    "DeleteRoute",
    errors.deleteRoute,
    (input) => new DeleteRouteCommand(input),
  );

  /** `GetRoutes` */
  readonly getRoutes = method<
    GetRoutesInput,
    GetRoutesOutput,
    Errors<"getRoutes">
  >(
    this,
    "GetRoutes",
    errors.getRoutes,
    (input) => new GetRoutesCommand(input),
  );

  /** `DeleteRouteRequestParameter` */
  readonly deleteRouteRequestParameter = method<
    DeleteRouteRequestParameterInput,
    DeleteRouteRequestParameterOutput,
    Errors<"deleteRouteRequestParameter">
  >(
    this,
    "DeleteRouteRequestParameter",
    errors.deleteRouteRequestParameter,
    (input) => new DeleteRouteRequestParameterCommand(input),
  );

  /** `CreateStage` */
  readonly createStage = method<
    CreateStageInput,
    CreateStageOutput,
    Errors<"createStage">
  >(
    this,
    "CreateStage",
    errors.createStage,
    (input) => new CreateStageCommand(input),
  );

  /** `GetStage` */
  readonly getStage = method<GetStageInput, GetStageOutput, Errors<"getStage">>(
    this,
    "GetStage",
    errors.getStage,
    (input) => new GetStageCommand(input),
  );

  /** `UpdateStage` */
  readonly updateStage = method<
    UpdateStageInput,
    UpdateStageOutput,
    Errors<"updateStage">
  >(
    this,
    "UpdateStage",
    errors.updateStage,
    (input) => new UpdateStageCommand(input),
  );

  /** `DeleteStage` */
  readonly deleteStage = method<
    DeleteStageInput,
    DeleteStageOutput,
    Errors<"deleteStage">
  >(
    this,
    "DeleteStage",
    errors.deleteStage,
    (input) => new DeleteStageCommand(input),
  );

  /** `GetStages` */
  readonly getStages = method<
    GetStagesInput,
    GetStagesOutput,
    Errors<"getStages">
  >(
    this,
    "GetStages",
    errors.getStages,
    (input) => new GetStagesCommand(input),
  );

  /** `DeleteAccessLogSettings` */
  readonly deleteAccessLogSettings = method<
    DeleteAccessLogSettingsInput,
    DeleteAccessLogSettingsOutput,
    Errors<"deleteAccessLogSettings">
  >(
    this,
    "DeleteAccessLogSettings",
    errors.deleteAccessLogSettings,
    (input) => new DeleteAccessLogSettingsCommand(input),
  );

  /** `DeleteRouteSettings` */
  readonly deleteRouteSettings = method<
    DeleteRouteSettingsInput,
    DeleteRouteSettingsOutput,
    Errors<"deleteRouteSettings">
  >(
    this,
    "DeleteRouteSettings",
    errors.deleteRouteSettings,
    (input) => new DeleteRouteSettingsCommand(input),
  );
}
