import { expect, test } from "vitest";
import { apis } from "../helpers.ts";
import { URL, apigw, retrying } from "./helpers.ts";

const create = apis();

test("the integration that quick create makes has ApiGatewayManaged true; UpdateIntegration changes its members and it stays managed; DeleteIntegration of it, after its route targets another integration, answers success and leaves it", async () => {
  const { ApiId } = await retrying(() =>
    create("integ-quick", { Target: URL }),
  );
  const { Items } = await apigw.getIntegrations({ ApiId: ApiId! });
  expect(Items).toHaveLength(1);
  const [managed] = Items!;
  expect(managed).toMatchObject({
    ApiGatewayManaged: true,
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: URL,
    IntegrationMethod: "ANY",
    PayloadFormatVersion: "1.0",
  });
  const IntegrationId = managed!.IntegrationId!;
  const updated = await apigw.updateIntegration({
    ApiId: ApiId!,
    IntegrationId,
    Description: "changed",
  });
  expect(updated.Description).toBe("changed");
  expect(updated.ApiGatewayManaged).toBe(true);
  // DeleteIntegration is refused while a route targets the integration, as
  // delete.test.ts shows, so the route is moved to another integration first.
  const other = await apigw.createIntegration({
    ApiId: ApiId!,
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: URL,
    IntegrationMethod: "GET",
    PayloadFormatVersion: "1.0",
  });
  const { Items: routes } = await apigw.getRoutes({ ApiId: ApiId! });
  await apigw.updateRoute({
    ApiId: ApiId!,
    RouteId: routes![0]!.RouteId!,
    Target: `integrations/${other.IntegrationId}`,
  });
  await apigw.deleteIntegration({ ApiId: ApiId!, IntegrationId });
  const read = await apigw.getIntegration({ ApiId: ApiId!, IntegrationId });
  expect(read).toMatchObject({
    ApiGatewayManaged: true,
    Description: "changed",
  });
});
