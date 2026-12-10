import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;
let connectId: string;

beforeAll(async () => {
  ApiId = (
    await createApi("route-ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
  connectId = (await client.createRoute({ ApiId, RouteKey: "$connect" }))
    .RouteId!;
});

test("a WebSocket API takes $connect, $disconnect, $default and any other key that doesn't start with $, such as one with a space or one that looks like an HTTP key, and refuses another key that starts with $", async () => {
  for (const RouteKey of [
    "$disconnect",
    "$default",
    "sendMessage",
    "a b",
    "GET /x",
  ]) {
    const route = await client.createRoute({ ApiId, RouteKey });
    expect(route.RouteKey).toBe(RouteKey);
  }
  expectError(
    await failure(client.createRoute({ ApiId, RouteKey: "$custom" })),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message: "The provided route key is not formatted properly",
    },
  );
});

test("a WebSocket route takes ApiKeyRequired true, a RouteResponseSelectionExpression and a ModelSelectionExpression, and refuses RequestModels that name a model the API doesn't have", async () => {
  const route = await client.createRoute({
    ApiId,
    RouteKey: "fields",
    ApiKeyRequired: true,
    RouteResponseSelectionExpression: "$default",
    ModelSelectionExpression: "$request.body.type",
  });
  expect(
    await client.getRoute({ ApiId, RouteId: route.RouteId! }),
  ).toMatchObject({
    ApiKeyRequired: true,
    RouteResponseSelectionExpression: "$default",
    ModelSelectionExpression: "$request.body.type",
  });
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "models",
        ModelSelectionExpression: "$request.body.type",
        RequestModels: { t: "Missing" },
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message: "Invalid model identifier specified: Missing",
    },
  );
});

test("on a WebSocket API, authorization is refused on a route other than $connect, JWT is refused on $connect, and AWS_IAM is taken on $connect", async () => {
  for (const AuthorizationType of ["AWS_IAM", "CUSTOM"] as const) {
    expectError(
      await failure(
        client.createRoute({ ApiId, RouteKey: "auth", AuthorizationType }),
      ),
      AwsInvalidInputError,
      {
        code: "BadRequestException",
        status: 400,
        message:
          "Currently, authorization is restricted to the $connect route only",
      },
    );
  }
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: connectId,
        AuthorizationType: "JWT",
        AuthorizerId: "abcdef",
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message:
        "Currently, JWT authorization type is restricted to APIs with a protocol type of HTTP",
    },
  );
  const iam = await client.updateRoute({
    ApiId,
    RouteId: connectId,
    AuthorizationType: "AWS_IAM",
  });
  expect(iam.AuthorizationType).toBe("AWS_IAM");
});

test("on a WebSocket API, RequestParameters are refused on a route other than $connect; on $connect, DeleteRouteRequestParameter removes one entry", async () => {
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "params",
        RequestParameters: { "route.request.header.a": { Required: true } },
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message:
        "Request parameters are only supported for the $connect route in WEBSOCKET APIs",
    },
  );
  await client.updateRoute({
    ApiId,
    RouteId: connectId,
    RequestParameters: {
      "route.request.header.a": { Required: true },
      "route.request.querystring.q": { Required: false },
    },
  });
  await client.deleteRouteRequestParameter({
    ApiId,
    RouteId: connectId,
    RequestParameterKey: "route.request.header.a",
  });
  const read = await client.getRoute({ ApiId, RouteId: connectId });
  expect(read.RequestParameters).toEqual({
    "route.request.querystring.q": { Required: false },
  });
});
