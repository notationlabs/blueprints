import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, apis, failure, withoutMetadata } from "../helpers.ts";
import {
  ISSUER,
  accountId,
  missingFunctionUri,
  unthrottled,
} from "./helpers.ts";

const create = apis();
let ApiId: string;
let uri: string;

beforeAll(async () => {
  ApiId = (
    await unthrottled(() =>
      create("auth-ws", {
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

test("a REQUEST authorizer of a WebSocket API needs no payload version or identity source, and takes route.request identity sources", async () => {
  const created = withoutMetadata(
    await apigw.createAuthorizer({
      ApiId,
      Name: "ws-min",
      AuthorizerType: "REQUEST",
      AuthorizerUri: uri,
    } as never),
  );
  expect(created).toEqual({
    AuthorizerId: expect.stringMatching(/^[a-z0-9]{6}$/),
    AuthorizerType: "REQUEST",
    Name: "ws-min",
    AuthorizerUri: uri,
  });
  const sources = await apigw.createAuthorizer({
    ApiId,
    Name: "ws-sources",
    AuthorizerType: "REQUEST",
    AuthorizerUri: uri,
    IdentitySource: [
      "route.request.header.Auth",
      "route.request.querystring.q",
    ],
  });
  expect(sources.IdentitySource).toEqual([
    "route.request.header.Auth",
    "route.request.querystring.q",
  ]);
});

test("a WebSocket API refuses a JWT authorizer, an HTTP API's identity source, and AuthorizerPayloadFormatVersion, AuthorizerResultTtlInSeconds and EnableSimpleResponses", async () => {
  const refuse = async (input: object, message: string) =>
    expectError(
      await failure(
        apigw.createAuthorizer({
          ApiId,
          Name: "ws-refused",
          AuthorizerType: "REQUEST",
          AuthorizerUri: uri,
          ...input,
        } as never),
      ),
      AwsInvalidInputError,
      badRequest(message),
    );
  await refuse(
    {
      AuthorizerType: "JWT",
      AuthorizerUri: undefined,
      IdentitySource: ["route.request.header.Auth"],
      JwtConfiguration: { Issuer: ISSUER, Audience: ["a"] },
    },
    "Invalid authorizer type. Only REQUEST authorizer type is supported on WEBSOCKET protocol Apis.",
  );
  await refuse(
    { IdentitySource: ["$request.header.Auth"] },
    "Invalid request identity source expression: $request.header.Auth. The sources must be separated by comma, and each source must be either a request parameter, matching 'route.request.querystring|header.[a-zA-Z0-9._-]+', or a stage variable, matching 'stageVariables.[a-zA-Z0-9._-]+', or a context parameter, matching 'context.[a-zA-Z0-9._-]+'",
  );
  await refuse(
    { AuthorizerPayloadFormatVersion: "2.0" },
    "AuthorizerPayloadFormatVersion cannot be set for WEBSOCKET protocol Apis.",
  );
  await refuse(
    {
      AuthorizerResultTtlInSeconds: 60,
      IdentitySource: ["route.request.header.Auth"],
    },
    "AuthorizerResultTtlInSeconds cannot be set for WEBSOCKET protocol Apis.",
  );
  await refuse(
    { EnableSimpleResponses: true },
    "EnableSimpleResponses cannot be set for WEBSOCKET protocol Apis.",
  );
});
