import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import {
  ISSUER,
  accountId,
  missingFunctionArn,
  missingFunctionUri,
  requestInput,
  unthrottled,
} from "./helpers.ts";

const create = apis();
let ApiId: string;
let account: string;
let uri: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-request"))).ApiId!;
  account = await accountId();
  uri = missingFunctionUri(account);
});

const badRequest = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateAuthorizer of a REQUEST authorizer of an HTTP API, with the URI of a function that doesn't exist and no identity source, answers its ID, type, name, URI and payload version only, and GetAuthorizer reads the same at once", async () => {
  const created = withoutMetadata(
    await apigw.createAuthorizer(requestInput(ApiId, "request-min", uri)),
  );
  expect(created).toEqual({
    AuthorizerId: expect.stringMatching(/^[a-z0-9]{6}$/),
    AuthorizerType: "REQUEST",
    Name: "request-min",
    AuthorizerUri: uri,
    AuthorizerPayloadFormatVersion: "2.0",
  });
  const read = withoutMetadata(
    await apigw.getAuthorizer({ ApiId, AuthorizerId: created.AuthorizerId! }),
  );
  expect(read).toEqual(created);
});

test("a REQUEST authorizer of an HTTP API refuses a missing AuthorizerPayloadFormatVersion or one other than 1.0 and 2.0, and EnableSimpleResponses with 1.0", async () => {
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "no-version", uri, {
          AuthorizerPayloadFormatVersion: undefined,
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "AuthorizerPayloadFormatVersion is a required parameter for REQUEST authorizer",
    ),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "version-3", uri, {
          AuthorizerPayloadFormatVersion: "3.0" as never,
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest("AuthorizerPayloadFormatVersion 3.0 is not supported"),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "simple-1", uri, {
          AuthorizerPayloadFormatVersion: "1.0",
          EnableSimpleResponses: true,
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      'EnableSimpleResponses can only be set for AuthorizerPayloadFormatVersion "2.0".',
    ),
  );
  const v1 = await apigw.createAuthorizer(
    requestInput(ApiId, "version-1", uri, {
      AuthorizerPayloadFormatVersion: "1.0",
    }),
  );
  expect(v1.AuthorizerPayloadFormatVersion).toBe("1.0");
});

test("a REQUEST authorizer refuses a missing AuthorizerUri, and one that isn't an API Gateway invocation ARN, such as a function ARN or a URL", async () => {
  expectError(
    await failure(
      apigw.createAuthorizer(requestInput(ApiId, "no-uri", undefined as never)),
    ),
    AwsInvalidInputError,
    badRequest("AuthorizerUri is a required field in an Authorizer"),
  );
  for (const bad of [missingFunctionArn(account), "https://example.com"]) {
    expectError(
      await failure(
        apigw.createAuthorizer(requestInput(ApiId, "bad-uri", bad)),
      ),
      AwsInvalidInputError,
      badRequest(
        `Invalid Authorizer URI: ${bad}. Authorizer URI should be a valid API Gateway ARN that represents a Lambda function invocation.`,
      ),
    );
  }
});

test("caching: AuthorizerResultTtlInSeconds from 0 to 3600 with an identity source is kept, above 0 without one and outside the range are refused", async () => {
  const cached = await apigw.createAuthorizer(
    requestInput(ApiId, "cached", uri, {
      AuthorizerResultTtlInSeconds: 3600,
      IdentitySource: ["$request.header.X", "$request.querystring.q"],
    }),
  );
  expect(cached.AuthorizerResultTtlInSeconds).toBe(3600);
  expect(cached.IdentitySource).toEqual([
    "$request.header.X",
    "$request.querystring.q",
  ]);
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "ttl-no-source", uri, {
          AuthorizerResultTtlInSeconds: 300,
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Identity source must be set if authorizer caching is enabled (TTL is greater than 0)",
    ),
  );
  for (const ttl of [3601, -1]) {
    expectError(
      await failure(
        apigw.createAuthorizer(
          requestInput(ApiId, "ttl-range", uri, {
            AuthorizerResultTtlInSeconds: ttl,
            IdentitySource: ["$request.header.X"],
          }),
        ),
      ),
      AwsInvalidInputError,
      badRequest(
        "Authorizer result TTL outside allowable range. TTL must be between 0 and 3600 seconds.",
      ),
    );
  }
});

test("a REQUEST authorizer of an HTTP API takes stage variables and context parameters as identity sources, and refuses a WebSocket API's form", async () => {
  const sources = await apigw.createAuthorizer(
    requestInput(ApiId, "sources", uri, {
      IdentitySource: ["$stageVariables.s", "$context.requestId"],
    }),
  );
  expect(sources.IdentitySource).toEqual([
    "$stageVariables.s",
    "$context.requestId",
  ]);
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "ws-source", uri, {
          IdentitySource: ["route.request.header.X"],
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid identity source expression: route.request.header.X. The source must be a request header, request querystring, stage variable or context parameter",
    ),
  );
});

test("AuthorizerCredentialsArn takes the ARN of a role that doesn't exist and refuses a value that isn't a role ARN", async () => {
  const role = `arn:aws:iam::${account}:role/bp-missing-role`;
  const created = await apigw.createAuthorizer(
    requestInput(ApiId, "credentials", uri, { AuthorizerCredentialsArn: role }),
  );
  expect(created.AuthorizerCredentialsArn).toBe(role);
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "bad-credentials", uri, {
          AuthorizerCredentialsArn: "role",
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest("Invalid role ARN"),
  );
});

test("a REQUEST authorizer keeps a JwtConfiguration, and an HTTP API refuses an AuthorizerType other than JWT and REQUEST", async () => {
  const created = await apigw.createAuthorizer(
    requestInput(ApiId, "request-jwt-config", uri, {
      JwtConfiguration: { Issuer: ISSUER, Audience: ["a"] },
    }),
  );
  const read = await apigw.getAuthorizer({
    ApiId,
    AuthorizerId: created.AuthorizerId!,
  });
  expect(read.JwtConfiguration).toEqual({ Issuer: ISSUER, Audience: ["a"] });
  expectError(
    await failure(
      apigw.createAuthorizer(
        requestInput(ApiId, "token", uri, { AuthorizerType: "TOKEN" } as never),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid authorizer type. Only JWT authorizer type is supported on HTTP protocol Apis.",
    ),
  );
});
