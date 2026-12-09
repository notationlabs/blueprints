import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure } from "../helpers.ts";
import { apiFactory, client, httpIntegration } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("route-target")).ApiId!;
});

// CreateRoute names the route `null`, and UpdateRoute names it by its ID.
const malformed = {
  code: "BadRequestException",
  status: 400,
  message:
    "Unexpected or malformed target in route {RouteId}. Correct format should be integrations/<integration_id>.",
};

test("Target integrations/{IntegrationId} is taken; a bare ID or another format is BadRequestException 400 on CreateRoute and UpdateRoute, and the ID of an integration that the API doesn't have is BadRequestException 400 with a message that differs between CreateRoute and UpdateRoute", async () => {
  const IntegrationId = await httpIntegration(ApiId);
  const route = await client.createRoute({
    ApiId,
    RouteKey: "GET /t",
    Target: `integrations/${IntegrationId}`,
  });
  expect(route.Target).toBe(`integrations/${IntegrationId}`);
  for (const Target of [IntegrationId, "foo"]) {
    expectError(
      await failure(
        client.createRoute({ ApiId, RouteKey: "GET /bad", Target }),
      ),
      AwsInvalidInputError,
      malformed,
    );
    expectError(
      await failure(
        client.updateRoute({ ApiId, RouteId: route.RouteId!, Target }),
      ),
      AwsInvalidInputError,
      malformed,
    );
  }
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "GET /missing",
        Target: "integrations/abcdefg",
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message:
        "Unable to find route target of type integrations with ID abcdefg",
    },
  );
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: route.RouteId!,
        Target: "integrations/abcdefg",
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message: "Integration with ID abcdefg does not exist",
    },
  );
});

test("DeleteIntegration of an integration that a route targets is ConflictException 409, which names the routes; UpdateRoute with an empty Target removes the target, and the integration can then be deleted", async () => {
  const IntegrationId = await httpIntegration(ApiId);
  const route = await client.createRoute({
    ApiId,
    RouteKey: "GET /in-use",
    Target: `integrations/${IntegrationId}`,
  });
  const RouteId = route.RouteId!;
  const refused = await failure(
    client.deleteIntegration({ ApiId, IntegrationId }),
  );
  // The error is DeleteIntegration's, which the integration's blueprint
  // classifies, so only its code, status and message are checked here.
  expect(refused).toMatchObject({ code: "ConflictException", status: 409 });
  expect(refused.message).toBe(
    `Cannot delete Integration because it is referenced by the following Routes with Ids: [${RouteId}]`,
  );
  const cleared = await client.updateRoute({ ApiId, RouteId, Target: "" });
  expect(cleared).not.toHaveProperty("Target");
  expect(await client.getRoute({ ApiId, RouteId })).not.toHaveProperty(
    "Target",
  );
  await client.deleteIntegration({ ApiId, IntegrationId });
});
