import { beforeAll, expect, test } from "vitest";
import { withoutMetadata } from "../helpers.ts";
import { apiFactory, client } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-create")).ApiId!;
});

test("CreateRoute of an HTTP API with only RouteKey answers a RouteId, ApiKeyRequired false and AuthorizationType NONE, and GetRoute reads the same at once", async () => {
  const created = withoutMetadata(
    await client.createRoute({ ApiId, RouteKey: "GET /pets" }),
  );
  expect(created).toEqual({
    ApiKeyRequired: false,
    AuthorizationType: "NONE",
    RouteId: expect.stringMatching(/^[a-z0-9]{7}$/),
    RouteKey: "GET /pets",
  });
  const read = withoutMetadata(
    await client.getRoute({ ApiId, RouteId: created.RouteId! }),
  );
  expect(read).toEqual(created);
});
