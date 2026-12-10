import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { missingApiId } from "../guard.ts";
import { apis, failure } from "../helpers.ts";
import { apigw, httpProxy, retrying } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-delete"))).ApiId!;
});

const integrationNotFound = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid Integration identifier specified",
};

const apiNotFound = {
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message: "Invalid API identifier specified {AccountId}:{ApiId}",
};

test("DeleteIntegration of an integration that a route targets is ConflictException 409 'Cannot delete Integration because it is referenced by the following Routes with Ids: [{RouteIds}]' and deletes nothing; once the route is deleted, it deletes the integration", async () => {
  const { IntegrationId } = await httpProxy(ApiId);
  const route = await apigw.createRoute({
    ApiId,
    RouteKey: "GET /x",
    Target: `integrations/${IntegrationId}`,
  });
  expectError(
    await failure(
      apigw.deleteIntegration({ ApiId, IntegrationId: IntegrationId! }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "ConflictException",
      status: 409,
      message: `Cannot delete Integration because it is referenced by the following Routes with Ids: [${route.RouteId}]`,
    },
  );
  await apigw.getIntegration({ ApiId, IntegrationId: IntegrationId! });
  await apigw.deleteRoute({ ApiId, RouteId: route.RouteId! });
  await apigw.deleteIntegration({ ApiId, IntegrationId: IntegrationId! });
});

test("after DeleteIntegration, GetIntegration, UpdateIntegration and DeleteIntegration of it are NotFoundException 404 'Invalid Integration identifier specified' at once", async () => {
  const { IntegrationId } = await httpProxy(ApiId);
  await apigw.deleteIntegration({ ApiId, IntegrationId: IntegrationId! });
  const key = { ApiId, IntegrationId: IntegrationId! };
  expectError(
    await failure(apigw.getIntegration(key)),
    AwsNotFoundError,
    integrationNotFound,
  );
  expectError(
    await failure(apigw.updateIntegration({ ...key, Description: "x" })),
    AwsNotFoundError,
    integrationNotFound,
  );
  expectError(
    await failure(apigw.deleteIntegration(key)),
    AwsNotFoundError,
    integrationNotFound,
  );
});

test("CreateIntegration with the ID of an API that doesn't exist is NotFoundException 404 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  const error = await failure(
    apigw.createIntegration({
      ApiId: missingApiId,
      IntegrationType: "HTTP_PROXY",
      IntegrationUri: "https://example.com",
      IntegrationMethod: "GET",
      PayloadFormatVersion: "1.0",
    }),
  );
  expectError(error, AwsInvalidInputError, {
    ...apiNotFound,
    kind: "invalid input",
  });
  expect(error.message).toMatch(new RegExp(`:${missingApiId}$`));
});

test("GetIntegration, GetIntegrations, UpdateIntegration and DeleteIntegration with the ID of an API that doesn't exist are NotFoundException 404 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  const key = { ApiId: missingApiId, IntegrationId: "abcdefg" };
  for (const call of [
    () => apigw.getIntegration(key),
    () => apigw.updateIntegration({ ...key, Description: "x" }),
    () => apigw.deleteIntegration(key),
    () => apigw.getIntegrations({ ApiId: missingApiId }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, apiNotFound);
    expect(error.message).toMatch(new RegExp(`:${missingApiId}$`));
  }
});

// Runs last, since it deletes the file's API.
test("deleting the API deletes its integrations: GetIntegration is then 'Invalid API identifier specified {AccountId}:{ApiId}'", async () => {
  const { IntegrationId } = await httpProxy(ApiId);
  await apigw.deleteApi({ ApiId });
  expectError(
    await failure(
      apigw.getIntegration({ ApiId, IntegrationId: IntegrationId! }),
    ),
    AwsNotFoundError,
    apiNotFound,
  );
});
