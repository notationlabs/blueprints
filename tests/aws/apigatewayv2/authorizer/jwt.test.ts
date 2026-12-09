import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import {
  ISSUER,
  accountId,
  jwtInput,
  missingFunctionUri,
  unthrottled,
} from "./helpers.ts";

const create = apis();
let ApiId: string;
let account: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-jwt"))).ApiId!;
  account = await accountId();
});

const badRequest = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateAuthorizer of a JWT authorizer answers its ID, type, name, identity source and JwtConfiguration only, and GetAuthorizer reads the same at once", async () => {
  const created = withoutMetadata(
    await apigw.createAuthorizer(jwtInput(ApiId, "jwt-min")),
  );
  expect(created).toEqual({
    AuthorizerId: expect.stringMatching(/^[a-z0-9]{6}$/),
    AuthorizerType: "JWT",
    Name: "jwt-min",
    IdentitySource: ["$request.header.Authorization"],
    JwtConfiguration: { Issuer: ISSUER, Audience: ["bp-audience"] },
  });
  const read = withoutMetadata(
    await apigw.getAuthorizer({ ApiId, AuthorizerId: created.AuthorizerId! }),
  );
  expect(read).toEqual(created);
});

test("a JWT authorizer refuses a missing JwtConfiguration, Issuer or Audience, an empty Audience, and an Issuer that isn't an https URL with a discovery document", async () => {
  const refuse = async (
    label: string,
    JwtConfiguration: object | undefined,
    message: string,
  ) =>
    expectError(
      await failure(
        apigw.createAuthorizer(
          jwtInput(ApiId, label, { JwtConfiguration } as never),
        ),
      ),
      AwsInvalidInputError,
      badRequest(message),
    );
  await refuse(
    "no-config",
    undefined,
    "JwtConfiguration must not be null for JWT Authorizer",
  );
  await refuse(
    "no-issuer",
    { Audience: ["a"] },
    "Invalid issuer: Issuer can not be empty for JWT Authorizer.",
  );
  await refuse(
    "no-audience",
    { Issuer: ISSUER },
    "Audience list must have at least 1 item for JWT Authorizer",
  );
  await refuse(
    "empty-audience",
    { Issuer: ISSUER, Audience: [] },
    "Audience list must have at least 1 item for JWT Authorizer",
  );
  await refuse(
    "http-issuer",
    { Issuer: "http://accounts.google.com", Audience: ["a"] },
    "Invalid issuer: Issuer is not a valid URL for JWT Authorizer",
  );
  await refuse(
    "word-issuer",
    { Issuer: "issuer", Audience: ["a"] },
    "Invalid issuer: Issuer is not a valid URL for JWT Authorizer",
  );
  await refuse(
    "no-discovery",
    { Issuer: "https://example.com", Audience: ["a"] },
    "Caught exception when connecting to https://example.com/.well-known/openid-configuration for issuer https://example.com. Please try again later. Error: Invalid issuer: https://example.com. Issuer must have a valid discovery endpoint ended with '/.well-known/openid-configuration'",
  );
});

test("a JWT authorizer takes one identity source, a request header or query string parameter, and refuses none, two or another kind of source", async () => {
  const query = await apigw.createAuthorizer(
    jwtInput(ApiId, "jwt-query", {
      IdentitySource: ["$request.querystring.token"],
    }),
  );
  expect(query.IdentitySource).toEqual(["$request.querystring.token"]);
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-no-source", {
          IdentitySource: undefined,
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest("Identity source is required for JWT Authorizer"),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-two-sources", {
          IdentitySource: ["$request.header.A", "$request.header.B"],
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid identity source expression: $request.header.A,$request.header.B. The source must be a request header or request querystring.",
    ),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-context-source", {
          IdentitySource: ["$context.requestId"],
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid identity source expression: $context.requestId. The source must be a request header or request querystring.",
    ),
  );
});

test("a JWT authorizer refuses AuthorizerResultTtlInSeconds above 0, AuthorizerPayloadFormatVersion and EnableSimpleResponses, and keeps an AuthorizerUri and an IdentityValidationExpression", async () => {
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-ttl", { AuthorizerResultTtlInSeconds: 10 }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "Cache is not available for JWT authorizer. TTL must be set to 0 to disable cache.",
    ),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-version", {
          AuthorizerPayloadFormatVersion: "2.0",
        }),
      ),
    ),
    AwsInvalidInputError,
    badRequest(
      "AuthorizerPayloadFormatVersion can only be set for REQUEST authorizer.",
    ),
  );
  expectError(
    await failure(
      apigw.createAuthorizer(
        jwtInput(ApiId, "jwt-simple", { EnableSimpleResponses: true }),
      ),
    ),
    AwsInvalidInputError,
    badRequest("EnableSimpleResponses can only be set for REQUEST authorizer."),
  );
  const kept = await apigw.createAuthorizer(
    jwtInput(ApiId, "jwt-extra", {
      AuthorizerUri: missingFunctionUri(account),
      IdentityValidationExpression: ".*",
    }),
  );
  const read = await apigw.getAuthorizer({
    ApiId,
    AuthorizerId: kept.AuthorizerId!,
  });
  expect(read.AuthorizerUri).toBe(missingFunctionUri(account));
  expect(read.IdentityValidationExpression).toBe(".*");
});
