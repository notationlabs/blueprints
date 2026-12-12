import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();

test("CreateRoute, GetRoute, UpdateRoute and GetRoutes answer without the ApiId", async () => {
  const { ApiId } = await createApi("route-never-returned");
  const created = await client.createRoute({ ApiId, RouteKey: "GET /a" });
  const key = { ApiId, RouteId: created.RouteId };
  const listed = await client.getRoutes({ ApiId });
  expect(listed.Items).toHaveLength(1);
  expectLeftOut(
    {
      CreateRoute: created,
      GetRoute: await client.getRoute(key),
      UpdateRoute: await client.updateRoute({ ...key, RouteKey: "GET /b" }),
      GetRoutes: listed,
    },
    { ApiId },
  );
});
