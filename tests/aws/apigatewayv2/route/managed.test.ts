import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { withoutMetadata } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();

test("the $default route that quick create makes has ApiGatewayManaged true; UpdateRoute changes it, its route key too, and DeleteRoute answers success but leaves it", async () => {
  const { ApiId } = await createApi("route-managed", {
    Target: "https://example.com",
  });
  const { Items } = await client.getRoutes({ ApiId: ApiId! });
  expect(Items).toHaveLength(1);
  const route = Items![0]!;
  expect(route).toMatchObject({
    RouteKey: "$default",
    ApiGatewayManaged: true,
    Target: expect.stringMatching(/^integrations\//),
  });
  const RouteId = route.RouteId!;
  const updated = await client.updateRoute({
    ApiId: ApiId!,
    RouteId,
    RouteKey: "GET /changed",
    OperationName: "changed",
  });
  expect(updated).toMatchObject({
    RouteKey: "GET /changed",
    OperationName: "changed",
    ApiGatewayManaged: true,
  });
  await client.deleteRoute({ ApiId: ApiId!, RouteId });
  await sleep(5000);
  expect(
    withoutMetadata(await client.getRoute({ ApiId: ApiId!, RouteId })),
  ).toEqual(withoutMetadata(updated));
});
