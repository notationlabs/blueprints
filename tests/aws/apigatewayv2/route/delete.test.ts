import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { destroyApi, failure } from "../helpers.ts";
import { apiFactory, client, throttled } from "./helpers.ts";

const createApi = apiFactory();

test("DeleteRoute removes the route at once: GetRoute is NotFoundException and GetRoutes no longer lists it", async () => {
  const { ApiId } = await createApi("route-delete");
  const { RouteId } = await client.createRoute({
    ApiId: ApiId!,
    RouteKey: "GET /gone",
  });
  await client.deleteRoute({ ApiId: ApiId!, RouteId: RouteId! });
  expectError(
    await failure(client.getRoute({ ApiId: ApiId!, RouteId: RouteId! })),
    AwsNotFoundError,
    {
      code: "NotFoundException",
      status: 404,
      message: "Invalid route identifier specified",
    },
  );
  const { Items } = await client.getRoutes({ ApiId: ApiId! });
  expect(Items).toEqual([]);
});

test("deleting the API deletes its routes: GetRoute is NotFoundException for the API", async () => {
  const { ApiId } = await createApi("route-api-delete");
  const { RouteId } = await client.createRoute({
    ApiId: ApiId!,
    RouteKey: "GET /x",
  });
  await throttled(() => destroyApi(ApiId!));
  expectError(
    await failure(client.getRoute({ ApiId: ApiId!, RouteId: RouteId! })),
    AwsNotFoundError,
    {
      code: "NotFoundException",
      status: 404,
      message: "Invalid API identifier specified {account}:{ApiId}",
    },
  );
});
