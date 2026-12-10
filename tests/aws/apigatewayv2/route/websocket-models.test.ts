import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, sdk, withoutMetadata } from "../helpers.ts";
import { apiFactory, client, throttled } from "./helpers.ts";

const createApi = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (
    await createApi("route-ws-models", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
  // Models have no blueprint, so the SDK makes them. Deleting the API
  // deletes them.
  for (const Name of ["M1", "M2"]) {
    await throttled(() =>
      sdk.createModel({
        ApiId,
        Name,
        ContentType: "application/json",
        Schema: JSON.stringify({ type: "object" }),
      }),
    );
  }
});

const noExpression = {
  code: "BadRequestException",
  status: 400,
  message:
    "A model selection expression is empty, yet request models were provided. Please nullify both or provide at least a model selection expression",
};

test("a WebSocket route takes RequestModels that name the API's models with a ModelSelectionExpression, and refuses them without one", async () => {
  const route = await client.createRoute({
    ApiId,
    RouteKey: "models",
    ModelSelectionExpression: "$request.body.type",
    RequestModels: { a: "M1", b: "M2" },
  });
  expect(
    withoutMetadata(await client.getRoute({ ApiId, RouteId: route.RouteId! })),
  ).toEqual({
    ApiKeyRequired: false,
    AuthorizationType: "NONE",
    ModelSelectionExpression: "$request.body.type",
    RequestModels: { a: "M1", b: "M2" },
    RouteId: route.RouteId,
    RouteKey: "models",
  });
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "no-expression",
        RequestModels: { a: "M1" },
      }),
    ),
    AwsInvalidInputError,
    noExpression,
  );
});

test("UpdateRoute replaces the RequestModels entries it is given and keeps the others, also when it is given none; an entry with an empty value removes it; the ModelSelectionExpression can be removed with an empty value only once no models are left", async () => {
  const { RouteId } = await client.createRoute({
    ApiId,
    RouteKey: "update-models",
    ModelSelectionExpression: "$request.body.type",
    RequestModels: { a: "M1", b: "M2" },
  });
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    RequestModels: { a: "M2" },
  });
  await client.updateRoute({ ApiId, RouteId: RouteId!, RequestModels: {} });
  expect(
    (await client.getRoute({ ApiId, RouteId: RouteId! })).RequestModels,
  ).toEqual({ a: "M2", b: "M2" });
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    RequestModels: { b: "" },
  });
  expect(
    (await client.getRoute({ ApiId, RouteId: RouteId! })).RequestModels,
  ).toEqual({ a: "M2" });
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: RouteId!,
        ModelSelectionExpression: "",
      }),
    ),
    AwsInvalidInputError,
    noExpression,
  );
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    RequestModels: { a: "" },
  });
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    ModelSelectionExpression: "",
  });
  const read = await client.getRoute({ ApiId, RouteId: RouteId! });
  expect(read).not.toHaveProperty("RequestModels");
  expect(read).not.toHaveProperty("ModelSelectionExpression");
});

test("a WebSocket route's RouteResponseSelectionExpression can only be $default, on CreateRoute and UpdateRoute, and UpdateRoute removes it with an empty value", async () => {
  const { RouteId } = await client.createRoute({
    ApiId,
    RouteKey: "two-way",
    RouteResponseSelectionExpression: "$default",
  });
  const refused = {
    code: "BadRequestException",
    status: 400,
    message:
      "Currently, only $default is supported as a route response selection expression. The creation of the RouteResponse with a key of $default will indicate to API Gateway that this Route is intended to handle two-way communication.",
  };
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: RouteId!,
        RouteResponseSelectionExpression: "$request.body.x",
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  expectError(
    await failure(
      client.createRoute({
        ApiId,
        RouteKey: "other-expression",
        RouteResponseSelectionExpression: "$request.body.x",
      }),
    ),
    AwsInvalidInputError,
    refused,
  );
  await client.updateRoute({
    ApiId,
    RouteId: RouteId!,
    RouteResponseSelectionExpression: "",
  });
  expect(
    await client.getRoute({ ApiId, RouteId: RouteId! }),
  ).not.toHaveProperty("RouteResponseSelectionExpression");
});

test("UpdateRoute changes the key of a WebSocket route, $connect too, and refuses a key that starts with $ other than $connect, $disconnect and $default", async () => {
  const custom = await client.createRoute({ ApiId, RouteKey: "before" });
  const connect = await client.createRoute({ ApiId, RouteKey: "$connect" });
  const renamed = await client.updateRoute({
    ApiId,
    RouteId: custom.RouteId!,
    RouteKey: "after",
  });
  expect(renamed.RouteKey).toBe("after");
  const moved = await client.updateRoute({
    ApiId,
    RouteId: connect.RouteId!,
    RouteKey: "was-connect",
  });
  expect(moved.RouteKey).toBe("was-connect");
  expectError(
    await failure(
      client.updateRoute({
        ApiId,
        RouteId: custom.RouteId!,
        RouteKey: "$custom",
      }),
    ),
    AwsInvalidInputError,
    {
      code: "BadRequestException",
      status: 400,
      message: "The provided route key is not formatted properly",
    },
  );
  expect(
    (await client.getRoute({ ApiId, RouteId: custom.RouteId! })).RouteKey,
  ).toBe("after");
});
