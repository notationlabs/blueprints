import { beforeAll, expect, test } from "vitest";
import { withoutMetadata } from "../helpers.ts";
import {
  apiFactory,
  client,
  httpIntegration,
  jwtAuthorizer,
} from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-update")).ApiId!;
});

test("UpdateRoute changes the members it is given and keeps the ones it leaves out; an empty OperationName removes it", async () => {
  const IntegrationId = await httpIntegration(ApiId);
  const AuthorizerId = await jwtAuthorizer(ApiId);
  const created = withoutMetadata(
    await client.createRoute({
      ApiId,
      RouteKey: "GET /keep",
      Target: `integrations/${IntegrationId}`,
      AuthorizationType: "JWT",
      AuthorizerId,
      AuthorizationScopes: ["read"],
      OperationName: "first",
      RequestParameters: { "route.request.header.a": { Required: true } },
    }),
  );
  const RouteId = created.RouteId!;
  const updated = withoutMetadata(
    await client.updateRoute({ ApiId, RouteId, OperationName: "second" }),
  );
  expect(updated).toEqual({ ...created, OperationName: "second" });
  expect(withoutMetadata(await client.getRoute({ ApiId, RouteId }))).toEqual(
    updated,
  );
  await client.updateRoute({ ApiId, RouteId, OperationName: "" });
  const read = withoutMetadata(await client.getRoute({ ApiId, RouteId }));
  const { OperationName, ...rest } = created;
  expect(read).toEqual(rest);
});
