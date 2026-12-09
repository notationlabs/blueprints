import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import {
  ISSUER,
  accountId,
  jwtInput,
  missingFunctionUri,
  requestInput,
  unthrottled,
} from "./helpers.ts";

const create = apis();
let ApiId: string;
let account: string;
let uri: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-update"))).ApiId!;
  account = await accountId();
  uri = missingFunctionUri(account);
});

test("UpdateAuthorizer keeps the fields that the request leaves out, answers the authorizer, and GetAuthorizer reads the change at once", async () => {
  const role = `arn:aws:iam::${account}:role/bp-missing-role`;
  const created = await apigw.createAuthorizer(
    requestInput(ApiId, "keep", uri, {
      IdentitySource: ["$request.header.X"],
      AuthorizerResultTtlInSeconds: 60,
      EnableSimpleResponses: true,
      AuthorizerCredentialsArn: role,
    }),
  );
  const AuthorizerId = created.AuthorizerId!;
  const updated = withoutMetadata(
    await apigw.updateAuthorizer({ ApiId, AuthorizerId, Name: "kept" }),
  );
  expect(updated).toEqual({ ...withoutMetadata(created), Name: "kept" });
  expect(
    withoutMetadata(await apigw.getAuthorizer({ ApiId, AuthorizerId })),
  ).toEqual(updated);
});

test("UpdateAuthorizer removes caching with TTL 0, the identity source with an empty list, and the credentials with an empty string", async () => {
  const created = await apigw.createAuthorizer(
    requestInput(ApiId, "unset", uri, {
      IdentitySource: ["$request.header.X"],
      AuthorizerResultTtlInSeconds: 60,
      AuthorizerCredentialsArn: `arn:aws:iam::${account}:role/bp-missing-role`,
    }),
  );
  const AuthorizerId = created.AuthorizerId!;
  expectError(
    await failure(
      apigw.updateAuthorizer({ ApiId, AuthorizerId, IdentitySource: [] }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "Identity source must be set if authorizer caching is enabled (TTL is greater than 0)",
    },
  );
  await apigw.updateAuthorizer({
    ApiId,
    AuthorizerId,
    AuthorizerResultTtlInSeconds: 0,
  });
  await apigw.updateAuthorizer({ ApiId, AuthorizerId, IdentitySource: [] });
  await apigw.updateAuthorizer({
    ApiId,
    AuthorizerId,
    AuthorizerCredentialsArn: "",
  });
  const read = withoutMetadata(
    await apigw.getAuthorizer({ ApiId, AuthorizerId }),
  );
  expect(read.AuthorizerResultTtlInSeconds).toBe(0);
  expect(read).not.toHaveProperty("IdentitySource");
  expect(read).not.toHaveProperty("AuthorizerCredentialsArn");
});

test("UpdateAuthorizer with JwtConfiguration replaces only the members that the request gives", async () => {
  const created = await apigw.createAuthorizer(
    jwtInput(ApiId, "jwt-merge", {
      JwtConfiguration: { Issuer: ISSUER, Audience: ["a", "b"] },
    }),
  );
  const updated = await apigw.updateAuthorizer({
    ApiId,
    AuthorizerId: created.AuthorizerId!,
    JwtConfiguration: { Audience: ["c"] },
  });
  expect(updated.JwtConfiguration).toEqual({ Issuer: ISSUER, Audience: ["c"] });
});

test("UpdateAuthorizer changes a JWT authorizer to REQUEST and drops its JwtConfiguration; back to JWT it needs AuthorizerPayloadFormatVersion sent as an empty string, and drops the AuthorizerUri", async () => {
  const created = await apigw.createAuthorizer(jwtInput(ApiId, "jwt-type"));
  const AuthorizerId = created.AuthorizerId!;
  const request = withoutMetadata(
    await apigw.updateAuthorizer({
      ApiId,
      AuthorizerId,
      AuthorizerType: "REQUEST",
      AuthorizerUri: uri,
      AuthorizerPayloadFormatVersion: "2.0",
    }),
  );
  expect(request).toEqual({
    AuthorizerId,
    AuthorizerType: "REQUEST",
    Name: "jwt-type",
    AuthorizerUri: uri,
    AuthorizerPayloadFormatVersion: "2.0",
    IdentitySource: ["$request.header.Authorization"],
  });
  const toJwt = {
    ApiId,
    AuthorizerId,
    AuthorizerType: "JWT" as const,
    JwtConfiguration: { Issuer: ISSUER, Audience: ["a"] },
  };
  expectError(
    await failure(apigw.updateAuthorizer(toJwt)),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message:
        "AuthorizerPayloadFormatVersion can only be set for REQUEST authorizer.",
    },
  );
  const jwt = withoutMetadata(
    await apigw.updateAuthorizer({
      ...toJwt,
      AuthorizerPayloadFormatVersion: "" as never,
    }),
  );
  expect(jwt).toEqual({
    AuthorizerId,
    AuthorizerType: "JWT",
    Name: "jwt-type",
    IdentitySource: ["$request.header.Authorization"],
    JwtConfiguration: { Issuer: ISSUER, Audience: ["a"] },
  });
});

test("a REQUEST authorizer that has EnableSimpleResponses, even false, can't be changed to JWT", async () => {
  const created = await apigw.createAuthorizer(
    requestInput(ApiId, "simple-type", uri, { EnableSimpleResponses: false }),
  );
  expectError(
    await failure(
      apigw.updateAuthorizer({
        ApiId,
        AuthorizerId: created.AuthorizerId!,
        AuthorizerType: "JWT",
        AuthorizerPayloadFormatVersion: "" as never,
        IdentitySource: ["$request.header.Authorization"],
        JwtConfiguration: { Issuer: ISSUER, Audience: ["a"] },
      }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "BadRequestException",
      status: 400,
      message: "EnableSimpleResponses can only be set for REQUEST authorizer.",
    },
  );
});
