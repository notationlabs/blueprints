import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { missingApiId } from "../guard.ts";
import { failure } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-not-found")).ApiId!;
});

// A route ID in the format of API Gateway's that no route has.
const missingRouteId = "abcdefg";

test("GetRoute, UpdateRoute, DeleteRoute and DeleteRouteRequestParameter of a route that the API doesn't have are NotFoundException 404 'Invalid route identifier specified'", async () => {
  const entry = {
    code: "NotFoundException",
    status: 404,
    message: "Invalid route identifier specified",
  };
  const RouteId = missingRouteId;
  for (const call of [
    () => client.getRoute({ ApiId, RouteId }),
    () => client.updateRoute({ ApiId, RouteId, OperationName: "x" }),
    () => client.deleteRoute({ ApiId, RouteId }),
    () =>
      client.deleteRouteRequestParameter({
        ApiId,
        RouteId,
        RequestParameterKey: "route.request.header.a",
      }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, entry);
  }
});

const apiNotFound = {
  code: "NotFoundException",
  status: 404,
  message: "Invalid API identifier specified {account}:{ApiId}",
};

test("CreateRoute on an API that doesn't exist is NotFoundException 404 'Invalid API identifier specified {account}:{ApiId}'", async () => {
  const ApiId = missingApiId;
  const error = await failure(
    client.createRoute({ ApiId, RouteKey: "GET /x" }),
  );
  expectError(error, AwsInvalidInputError, {
    ...apiNotFound,
    kind: "invalid input",
  });
  expect(error.message).toMatch(new RegExp(`^.*\\d{12}:${ApiId}$`));
});

test("GetRoute, GetRoutes, UpdateRoute, DeleteRoute and DeleteRouteRequestParameter on an API that doesn't exist are NotFoundException 404 'Invalid API identifier specified {account}:{ApiId}'", async () => {
  const entry = { ...apiNotFound, kind: "not found" };
  const ApiId = missingApiId;
  const RouteId = missingRouteId;
  for (const call of [
    () => client.getRoute({ ApiId, RouteId }),
    () => client.updateRoute({ ApiId, RouteId, OperationName: "x" }),
    () => client.deleteRoute({ ApiId, RouteId }),
    () => client.getRoutes({ ApiId }),
    () =>
      client.deleteRouteRequestParameter({
        ApiId,
        RouteId,
        RequestParameterKey: "route.request.header.a",
      }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, entry);
    expect(error.message).toMatch(new RegExp(`^.*\\d{12}:${ApiId}$`));
  }
});
