import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, withoutMetadata } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-http")).ApiId!;
});

const badRequest = (message: string) => ({
  code: "BadRequestException",
  status: 400,
  message,
});

test("an HTTP API refuses ApiKeyRequired true, a ModelSelectionExpression and a RouteResponseSelectionExpression on CreateRoute and UpdateRoute, which then changes nothing, and RequestModels without a ModelSelectionExpression", async () => {
  const { RouteId } = await client.createRoute({ ApiId, RouteKey: "GET /u" });
  // Each input is sent to CreateRoute and as a change of the route above.
  const refused = async (input: object, message: string) => {
    expectError(
      await failure(
        client.createRoute({ ApiId, RouteKey: "GET /refused", ...input }),
      ),
      AwsInvalidInputError,
      badRequest(message),
    );
    expectError(
      await failure(client.updateRoute({ ApiId, RouteId: RouteId!, ...input })),
      AwsInvalidInputError,
      badRequest(message),
    );
  };
  // CreateRoute names the route `null`, and UpdateRoute names it by its ID.
  await refused(
    { ApiKeyRequired: true },
    "ApiKeyRequired is not currently supported for HTTP APIs. Please set ApiKeyRequired to false for route {RouteId}",
  );
  await refused(
    { ModelSelectionExpression: "$request.header.ct" },
    "Currently, model selection expressions are not supported for APIs with a protocol type of HTTP",
  );
  await refused(
    { RouteResponseSelectionExpression: "$default" },
    "Currently, a route response selection expression is not necessary for APIs with  a protocol type of HTTP",
  );
  expect(
    withoutMetadata(await client.getRoute({ ApiId, RouteId: RouteId! })),
  ).toEqual({
    ApiKeyRequired: false,
    AuthorizationType: "NONE",
    RouteId,
    RouteKey: "GET /u",
  });
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /m",
        RequestModels: { "application/json": "M" },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "A model selection expression is empty, yet request models were provided. Please nullify both or provide at least a model selection expression",
    ),
  );
});

test("an HTTP route takes RequestParameters; UpdateRoute adds the entries it is given, replaces the value of a key that the route has, and keeps the others, also when it is given none, DeleteRouteRequestParameter removes one, and a key it doesn't have is NotFoundException 404", async () => {
  const route = await client.createRoute({
    ApiId,
    RouteKey: "GET /p",
    RequestParameters: { "route.request.header.a": { Required: true } },
  });
  expect(route.RequestParameters).toEqual({
    "route.request.header.a": { Required: true },
  });
  const RouteId = route.RouteId!;
  await client.updateRoute({
    ApiId,
    RouteId,
    RequestParameters: { "route.request.querystring.b": { Required: false } },
  });
  await client.updateRoute({ ApiId, RouteId, RequestParameters: {} });
  expect((await client.getRoute({ ApiId, RouteId })).RequestParameters).toEqual(
    {
      "route.request.header.a": { Required: true },
      "route.request.querystring.b": { Required: false },
    },
  );
  await client.updateRoute({
    ApiId,
    RouteId,
    RequestParameters: { "route.request.querystring.b": { Required: true } },
  });
  expect((await client.getRoute({ ApiId, RouteId })).RequestParameters).toEqual(
    {
      "route.request.header.a": { Required: true },
      "route.request.querystring.b": { Required: true },
    },
  );
  await client.deleteRouteRequestParameter({
    ApiId,
    RouteId,
    RequestParameterKey: "route.request.header.a",
  });
  expect((await client.getRoute({ ApiId, RouteId })).RequestParameters).toEqual(
    { "route.request.querystring.b": { Required: true } },
  );
  expectError(
    await failure(
      client.deleteRouteRequestParameter({
        ApiId,
        RouteId,
        RequestParameterKey: "route.request.header.a",
      }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "NotFoundException",
      status: 404,
      message: "Invalid request parameter specified",
    },
  );
});

test("a RequestParameters key that isn't a mapping expression is BadRequestException 400", async () => {
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /bp",
        RequestParameters: { foo: { Required: true } },
      }),
    ),
    AwsInvalidInputError,
    badRequest(
      "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid mapping expression specified: foo]",
    ),
  );
});
