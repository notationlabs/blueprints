import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, failure, withoutMetadata } from "../helpers.ts";
import { apiFactory, listed } from "./helpers.ts";

// The settings that only one protocol type takes. One HTTP API and one
// WebSocket API serve every test of the file.

const { createApi, refusedCreate } = apiFactory();

let http: string;
let ws: string;

beforeAll(async () => {
  http = (await createApi("http")).ApiId!;
  ws = (
    await createApi("ws", {
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
    })
  ).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateApi of a WebSocket API without RouteSelectionExpression is BadRequestException 'Invalid routeSelectionExpression'", async () => {
  expectError(
    await refusedCreate({ Name: "bp-ws-no-rse", ProtocolType: "WEBSOCKET" }),
    AwsInvalidInputError,
    invalid("Invalid routeSelectionExpression"),
  );
});

test("a ProtocolType other than HTTP and WEBSOCKET is BadRequestException 'Invalid protocol specified. Must be one of [HTTP, WEBSOCKET]'", async () => {
  expectError(
    await refusedCreate({ Name: "bp-rest", ProtocolType: "REST" as never }),
    AwsInvalidInputError,
    invalid("Invalid protocol specified. Must be one of [HTTP, WEBSOCKET]"),
  );
});

test("CorsConfiguration on a WebSocket API is BadRequestException 'Cors is not supported for WEBSOCKET protocolType ', on CreateApi and UpdateApi", async () => {
  const entry = invalid("Cors is not supported for WEBSOCKET protocolType ");
  expectError(
    await refusedCreate({
      Name: "bp-ws-cors",
      ProtocolType: "WEBSOCKET",
      RouteSelectionExpression: "$request.body.action",
      CorsConfiguration: { AllowOrigins: ["*"] },
    }),
    AwsInvalidInputError,
    entry,
  );
  expectError(
    await failure(
      apigw.updateApi({
        ApiId: ws,
        CorsConfiguration: { AllowOrigins: ["*"] },
      }),
    ),
    AwsInvalidInputError,
    entry,
  );
});

test("an HTTP API's RouteSelectionExpression can only be ${request.method} ${request.path} or the default $request.method $request.path: another is BadRequestException on CreateApi and UpdateApi, and each of the two is stored as given", async () => {
  const entry = invalid(
    'Route selection expression is currently limited to "${request.method} ${request.path}"',
  );
  expectError(
    await refusedCreate({
      Name: "bp-http-rse",
      ProtocolType: "HTTP",
      RouteSelectionExpression: "$request.body.action",
    }),
    AwsInvalidInputError,
    entry,
  );
  expectError(
    await failure(
      apigw.updateApi({
        ApiId: http,
        RouteSelectionExpression: "$request.body.action",
      }),
    ),
    AwsInvalidInputError,
    entry,
  );
  const updated = await apigw.updateApi({
    ApiId: http,
    RouteSelectionExpression: "${request.method} ${request.path}",
  });
  expect(updated.RouteSelectionExpression).toBe(
    "${request.method} ${request.path}",
  );
  const braceless = "$request.method $request.path";
  const back = await apigw.updateApi({
    ApiId: http,
    RouteSelectionExpression: braceless,
  });
  expect(back.RouteSelectionExpression).toBe(braceless);
  const created = await createApi("http-rse", {
    RouteSelectionExpression: braceless,
  });
  expect(created.RouteSelectionExpression).toBe(braceless);
});

test("a WebSocket API's RouteSelectionExpression can be changed to any string", async () => {
  const updated = await apigw.updateApi({
    ApiId: ws,
    RouteSelectionExpression: "not an expression",
  });
  expect(updated.RouteSelectionExpression).toBe("not an expression");
});

test("UpdateApi of an HTTP API with DisableSchemaValidation, true or false, is BadRequestException 'HTTP APIs currently do not support schema validation'; CreateApi takes false", async () => {
  for (const DisableSchemaValidation of [true, false]) {
    expectError(
      await failure(apigw.updateApi({ ApiId: http, DisableSchemaValidation })),
      AwsInvalidInputError,
      invalid("HTTP APIs currently do not support schema validation"),
    );
  }
  await createApi("http-dsv", { DisableSchemaValidation: false });
});

test("a WebSocket API takes DisableSchemaValidation true, and no answer or read returns DisableSchemaValidation", async () => {
  const updated = withoutMetadata(
    await apigw.updateApi({ ApiId: ws, DisableSchemaValidation: true }),
  );
  expect(updated).not.toHaveProperty("DisableSchemaValidation");
  const read = withoutMetadata(await apigw.getApi({ ApiId: ws }));
  expect(read).not.toHaveProperty("DisableSchemaValidation");
  expect(await listed(ws)).not.toHaveProperty("DisableSchemaValidation");
});

test("UpdateApi of an HTTP API with any ApiKeySelectionExpression, valid or not, even the default, is BadRequestException 'HTTP APIs currently do not support an ApiKeySelectionExpression'; CreateApi takes the default", async () => {
  const entry = invalid(
    "HTTP APIs currently do not support an ApiKeySelectionExpression",
  );
  for (const ApiKeySelectionExpression of [
    "$request.header.x-api-key",
    "$context.authorizer.usageIdentifierKey",
    "foo",
  ]) {
    expectError(
      await failure(
        apigw.updateApi({
          ApiId: http,
          ApiKeySelectionExpression: ApiKeySelectionExpression as never,
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  }
  const created = await createApi("http-akse", {
    ApiKeySelectionExpression: "$request.header.x-api-key",
  });
  expect(created.ApiKeySelectionExpression).toBe("$request.header.x-api-key");
});

test("a WebSocket API's ApiKeySelectionExpression is $request.header.x-api-key or $context.authorizer.usageIdentifierKey; another is BadRequestException", async () => {
  const updated = await apigw.updateApi({
    ApiId: ws,
    ApiKeySelectionExpression: "$context.authorizer.usageIdentifierKey",
  });
  expect(updated.ApiKeySelectionExpression).toBe(
    "$context.authorizer.usageIdentifierKey",
  );
  expectError(
    await failure(
      apigw.updateApi({
        ApiId: ws,
        ApiKeySelectionExpression: "foo" as never,
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Invalid api key selection expression. Valid values are $request.header.x-api-key and $context.authorizer.usageIdentifierKey",
    ),
  );
});
