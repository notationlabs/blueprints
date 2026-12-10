import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import {
  accountId,
  jwtInput,
  missingFunctionUri,
  requestInput,
  unthrottled,
} from "./helpers.ts";

// update.test.ts proves that changing a REQUEST authorizer to JWT
// needs AuthorizerPayloadFormatVersion "", which removes it. These tests show
// what "" does on the other authorizers.

const create = apis();
let ApiId: string;
let webSocketApiId: string;
let uri: string;

beforeAll(async () => {
  ApiId = (await unthrottled(() => create("auth-payload"))).ApiId!;
  webSocketApiId = (
    await unthrottled(() =>
      create("auth-payload-ws", {
        ProtocolType: "WEBSOCKET",
        RouteSelectionExpression: "$request.body.action",
      }),
    )
  ).ApiId!;
  uri = missingFunctionUri(await accountId());
});

const badRequest = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("UpdateAuthorizer of a REQUEST authorizer of an HTTP API with AuthorizerPayloadFormatVersion '' is BadRequestException 400 'AuthorizerPayloadFormatVersion is a required parameter for REQUEST authorizer', and with ' ' 'AuthorizerPayloadFormatVersion {Version} is not supported'; both keep the version", async () => {
  const created = withoutMetadata(
    await apigw.createAuthorizer(requestInput(ApiId, "request", uri)),
  );
  const AuthorizerId = created.AuthorizerId!;
  expectError(
    await failure(
      apigw.updateAuthorizer({
        ApiId,
        AuthorizerId,
        AuthorizerPayloadFormatVersion: "" as never,
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "AuthorizerPayloadFormatVersion is a required parameter for REQUEST authorizer",
    ),
  );
  expectError(
    await failure(
      apigw.updateAuthorizer({
        ApiId,
        AuthorizerId,
        AuthorizerPayloadFormatVersion: " " as never,
      }),
    ),
    AwsInvalidInputError,
    badRequest("AuthorizerPayloadFormatVersion   is not supported"),
  );
  expect(
    withoutMetadata(await apigw.getAuthorizer({ ApiId, AuthorizerId })),
  ).toEqual(created);
});

test("UpdateAuthorizer with AuthorizerPayloadFormatVersion '' changes nothing on a JWT authorizer or on a REQUEST authorizer of a WebSocket API", async () => {
  const jwt = withoutMetadata(
    await apigw.createAuthorizer(jwtInput(ApiId, "jwt")),
  );
  expect(
    withoutMetadata(
      await apigw.updateAuthorizer({
        ApiId,
        AuthorizerId: jwt.AuthorizerId!,
        AuthorizerPayloadFormatVersion: "" as never,
      }),
    ),
  ).toEqual(jwt);
  const webSocket = withoutMetadata(
    await apigw.createAuthorizer({
      ApiId: webSocketApiId,
      Name: "ws",
      AuthorizerType: "REQUEST",
      AuthorizerUri: uri,
    } as never),
  );
  expect(
    withoutMetadata(
      await apigw.updateAuthorizer({
        ApiId: webSocketApiId,
        AuthorizerId: webSocket.AuthorizerId!,
        AuthorizerPayloadFormatVersion: "" as never,
      }),
    ),
  ).toEqual(webSocket);
});

test("CreateAuthorizer refuses AuthorizerPayloadFormatVersion '': on a REQUEST authorizer of an HTTP API with 'AuthorizerPayloadFormatVersion {Version} is not supported', on a JWT authorizer with 'can only be set for REQUEST authorizer', and on a WebSocket API with 'cannot be set for WEBSOCKET protocol Apis'", async () => {
  const empty = { AuthorizerPayloadFormatVersion: "" as never };
  expectError(
    await failure(
      apigw.createAuthorizer(requestInput(ApiId, "request-empty", uri, empty)),
    ),
    AwsInvalidInputError,
    badRequest("AuthorizerPayloadFormatVersion  is not supported"),
  );
  expectError(
    await failure(apigw.createAuthorizer(jwtInput(ApiId, "jwt-empty", empty))),
    AwsInvalidInputError,
    badRequest(
      "AuthorizerPayloadFormatVersion can only be set for REQUEST authorizer.",
    ),
  );
  expectError(
    await failure(
      apigw.createAuthorizer({
        ApiId: webSocketApiId,
        Name: "ws-empty",
        AuthorizerType: "REQUEST",
        AuthorizerUri: uri,
        ...empty,
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "AuthorizerPayloadFormatVersion cannot be set for WEBSOCKET protocol Apis.",
    ),
  );
});
