import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure, withoutMetadata } from "../helpers.ts";
import { apigw, httpProxy, retrying } from "./helpers.ts";

const create = apis();
let ApiId: string;
let webSocketApiId: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-response"))).ApiId!;
  webSocketApiId = (
    await retrying(() =>
      create("integ-response-ws", {
        ProtocolType: "WEBSOCKET",
        RouteSelectionExpression: "$request.body.action",
      }),
    )
  ).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateIntegration stores ResponseParameters, a map of status codes to maps of mappings, and GetIntegration reads them at once; without them, or with {}, the read has no ResponseParameters", async () => {
  const ResponseParameters = {
    "200": {
      "overwrite:header.a": "1",
      "append:header.b": "$context.requestId",
      "remove:header.c": "''",
    },
    "404": { "overwrite:statuscode": "410" },
  };
  const created = withoutMetadata(
    await httpProxy(ApiId, { ResponseParameters }),
  );
  expect(created.ResponseParameters).toEqual(ResponseParameters);
  expect(
    withoutMetadata(
      await apigw.getIntegration({
        ApiId,
        IntegrationId: created.IntegrationId!,
      }),
    ),
  ).toEqual(created);
  for (const input of [{}, { ResponseParameters: {} }]) {
    const { IntegrationId } = await httpProxy(ApiId, input);
    expect(
      await apigw.getIntegration({ ApiId, IntegrationId: IntegrationId! }),
    ).not.toHaveProperty("ResponseParameters");
  }
});

test("UpdateIntegration merges ResponseParameters: it adds or replaces the status codes and mappings it is sent and keeps the others, a mapping with an empty value is removed, a status code with {} is removed, and {} changes nothing; GetIntegration reads each change at once", async () => {
  const { IntegrationId } = await httpProxy(ApiId, {
    ResponseParameters: {
      "200": { "overwrite:header.a": "1", "append:header.b": "2" },
      "404": { "overwrite:statuscode": "410" },
    },
  });
  const update = async (ResponseParameters: Record<string, object>) => {
    const answer = await apigw.updateIntegration({
      ApiId,
      IntegrationId: IntegrationId!,
      ResponseParameters: ResponseParameters as never,
    });
    const read = await apigw.getIntegration({
      ApiId,
      IntegrationId: IntegrationId!,
    });
    expect(read.ResponseParameters).toEqual(answer.ResponseParameters);
    return answer.ResponseParameters;
  };
  expect(
    await update({
      "500": { "overwrite:header.c": "3" },
      "200": { "overwrite:header.a": "changed", "remove:header.d": "''" },
    }),
  ).toEqual({
    "200": {
      "overwrite:header.a": "changed",
      "append:header.b": "2",
      "remove:header.d": "''",
    },
    "404": { "overwrite:statuscode": "410" },
    "500": { "overwrite:header.c": "3" },
  });
  expect(await update({ "200": { "overwrite:header.a": "" } })).toEqual({
    "200": { "append:header.b": "2", "remove:header.d": "''" },
    "404": { "overwrite:statuscode": "410" },
    "500": { "overwrite:header.c": "3" },
  });
  expect(await update({ "500": {} })).toEqual({
    "200": { "append:header.b": "2", "remove:header.d": "''" },
    "404": { "overwrite:statuscode": "410" },
  });
  expect(await update({})).toEqual({
    "200": { "append:header.b": "2", "remove:header.d": "''" },
    "404": { "overwrite:statuscode": "410" },
  });
});

test("a status code whose last mapping UpdateIntegration removes is removed too; once no status code is left, the read returns ResponseParameters {}", async () => {
  const { IntegrationId } = await httpProxy(ApiId, {
    ResponseParameters: {
      "200": { "overwrite:header.a": "1" },
      "404": { "overwrite:statuscode": "410" },
    },
  });
  const emptied = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    ResponseParameters: { "404": { "overwrite:statuscode": "" } },
  });
  expect(emptied.ResponseParameters).toEqual({
    "200": { "overwrite:header.a": "1" },
  });
  await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    ResponseParameters: { "200": {} },
  });
  const read = await apigw.getIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
  });
  expect(read.ResponseParameters).toEqual({});
});

test("a status code outside 200 to 599 is BadRequestException 400 'Invalid mapping expression specified: Validation Result: warnings : [], errors : [Status Code {code} is not valid.]', and a mapping other than overwrite:statuscode or an action on a header 'Invalid mapping expression specified: ... [Invalid Response Actioned Parameter destination specified: {key}]'", async () => {
  const { IntegrationId } = await httpProxy(ApiId);
  const update = (ResponseParameters: Record<string, Record<string, string>>) =>
    apigw.updateIntegration({
      ApiId,
      IntegrationId: IntegrationId!,
      ResponseParameters,
    });
  const accepted = await update({
    "200": { "overwrite:header.a": "1" },
    "599": { "overwrite:header.a": "1" },
  });
  expect(Object.keys(accepted.ResponseParameters!).sort()).toEqual([
    "200",
    "599",
  ]);
  for (const code of ["199", "600", "abc"]) {
    expectError(
      await failure(update({ [code]: { "overwrite:header.a": "1" } })),
      AwsInvalidInputError,
      invalid(
        `Invalid mapping expression specified: Validation Result: warnings : [], errors : [Status Code ${code} is not valid.]`,
      ),
    );
  }
  for (const key of ["overwrite:querystring.a", "overwrite:path", "foo"]) {
    expectError(
      await failure(update({ "200": { [key]: "1" } })),
      AwsInvalidInputError,
      invalid(
        `Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid Response Actioned Parameter destination specified: ${key}]`,
      ),
    );
  }
});

test("on a WebSocket API, ResponseParameters is BadRequestException 400 'Response parameters are only supported for HTTP APIs.'", async () => {
  expectError(
    await failure(
      apigw.createIntegration({
        ApiId: webSocketApiId,
        IntegrationType: "MOCK",
        ResponseParameters: { "200": { "overwrite:header.a": "1" } },
      }),
    ),
    AwsInvalidInputError,
    invalid("Response parameters are only supported for HTTP APIs."),
  );
});
