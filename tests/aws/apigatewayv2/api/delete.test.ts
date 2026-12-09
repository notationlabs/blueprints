import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apiArn, apigw, failure } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi } = apiFactory();

test("deleting an API deletes its routes, integrations and stages at once: after DeleteApi, GetApi, DeleteApi again, and GetRoute, GetIntegration and GetStage of what it had are NotFoundException 'Invalid API identifier specified {account}:{ApiId}', and GetTags 'Resource was not found'", async () => {
  // Quick create gives the API a route, an integration and a stage.
  const { ApiId } = await createApi("delete", {
    Target: "https://example.com",
  });
  const [route] = (await apigw.getRoutes({ ApiId: ApiId! })).Items!;
  const [integration] = (await apigw.getIntegrations({ ApiId: ApiId! })).Items!;
  const [stage] = (await apigw.getStages({ ApiId: ApiId! })).Items!;
  expect(route && integration && stage).toBeTruthy();

  await apigw.deleteApi({ ApiId: ApiId! });

  const entry = {
    kind: "not found",
    code: "NotFoundException",
    status: 404,
    message: "Invalid API identifier specified {account}:{ApiId}",
  };
  for (const call of [
    () => apigw.getApi({ ApiId: ApiId! }),
    () => apigw.deleteApi({ ApiId: ApiId! }),
    () => apigw.getRoute({ ApiId: ApiId!, RouteId: route!.RouteId! }),
    () =>
      apigw.getIntegration({
        ApiId: ApiId!,
        IntegrationId: integration!.IntegrationId!,
      }),
    () => apigw.getStage({ ApiId: ApiId!, StageName: stage!.StageName! }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, entry);
    expect(error.message).toContain(ApiId!);
  }
  expectError(
    await failure(apigw.getTags({ ResourceArn: apiArn(ApiId!) })),
    AwsNotFoundError,
    { ...entry, message: "Resource was not found" },
  );
});
