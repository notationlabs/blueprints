import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type CreateIntegrationInput,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure, invocationUri, withoutMetadata } from "../helpers.ts";
import { URL, apigw, retrying } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (
    await retrying(() =>
      create("integ-ws", {
        ProtocolType: "WEBSOCKET",
        RouteSelectionExpression: "$request.body.action",
      }),
    )
  ).ApiId!;
});

// A function ARN in another account. A WebSocket API's integration doesn't
// check that the function exists, and nothing invokes it.
const FUNCTION = "arn:aws:lambda:eu-north-1:111111111111:function:x";

const integration = (input: Partial<CreateIntegrationInput>) =>
  apigw.createIntegration({
    ApiId,
    IntegrationType: "MOCK",
    ...input,
  } as CreateIntegrationInput);

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("a WebSocket API's MOCK integration needs only its type, and answers ConnectionType INTERNET, PassthroughBehavior WHEN_NO_MATCH, PayloadFormatVersion 1.0, TimeoutInMillis 29000 and IntegrationResponseSelectionExpression ${integration.response.statuscode}", async () => {
  const created = withoutMetadata(await integration({}));
  expect(created).toEqual({
    ConnectionType: "INTERNET",
    IntegrationId: expect.any(String),
    IntegrationResponseSelectionExpression:
      "${integration.response.statuscode}",
    IntegrationType: "MOCK",
    PassthroughBehavior: "WHEN_NO_MATCH",
    PayloadFormatVersion: "1.0",
    TimeoutInMillis: 29000,
  });
});

test("a WebSocket API's integration keeps PassthroughBehavior, RequestTemplates, TemplateSelectionExpression and ContentHandlingStrategy; a PassthroughBehavior that isn't one of the values is accepted and WHEN_NO_MATCH is kept", async () => {
  const input = {
    PassthroughBehavior: "NEVER",
    RequestTemplates: { "application/json": '{"statusCode": 200}' },
    TemplateSelectionExpression: "\\$default",
    ContentHandlingStrategy: "CONVERT_TO_TEXT",
  } as const;
  const created = await integration(input);
  expect(created).toMatchObject(input);
  const bogus = await integration({ PassthroughBehavior: "BOGUS" as never });
  expect(bogus.PassthroughBehavior).toBe("WHEN_NO_MATCH");
});

test("a WebSocket API's HTTP and AWS integrations answer the selection expression of their responses, and its HTTP_PROXY and AWS_PROXY integrations answer none; AWS_PROXY takes a function ARN or an invocation URI, with IntegrationMethod POST by default", async () => {
  const http = await integration({
    IntegrationType: "HTTP",
    IntegrationUri: URL,
    IntegrationMethod: "POST",
  });
  expect(http.IntegrationResponseSelectionExpression).toBe(
    "${integration.response.statuscode}",
  );
  const aws = await integration({
    IntegrationType: "AWS",
    IntegrationUri: invocationUri(FUNCTION),
    IntegrationMethod: "POST",
  });
  expect(aws.IntegrationResponseSelectionExpression).toBe(
    "${integration.response.body.errorMessage}",
  );
  const httpProxy = await integration({
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: URL,
    IntegrationMethod: "POST",
  });
  expect(httpProxy.IntegrationResponseSelectionExpression).toBeUndefined();
  for (const uri of [FUNCTION, invocationUri(FUNCTION)]) {
    const proxy = await integration({
      IntegrationType: "AWS_PROXY",
      IntegrationUri: uri,
    });
    expect(proxy.IntegrationResponseSelectionExpression).toBeUndefined();
    expect(proxy.IntegrationUri).toBe(uri);
    expect(proxy.IntegrationMethod).toBe("POST");
  }
});

test("a WebSocket API's HTTP_PROXY and HTTP integrations without IntegrationMethod are 'HttpMethod parameter method must be specified for integrationType HTTPPROXY' and '... HTTP'; an AWS integration without it gets POST", async () => {
  expectError(
    await failure(
      integration({ IntegrationType: "HTTP_PROXY", IntegrationUri: URL }),
    ),
    AwsInvalidInputError,
    invalid(
      "HttpMethod parameter method must be specified for integrationType HTTPPROXY",
    ),
  );
  expectError(
    await failure(
      integration({ IntegrationType: "HTTP", IntegrationUri: URL }),
    ),
    AwsInvalidInputError,
    invalid(
      "HttpMethod parameter method must be specified for integrationType HTTP",
    ),
  );
  const aws = await integration({
    IntegrationType: "AWS",
    IntegrationUri: invocationUri(FUNCTION),
  });
  expect(aws.IntegrationMethod).toBe("POST");
});

test("a WebSocket API's TimeoutInMillis of 29000 is accepted and 29001 is 'Timeout should be between 50 ms and 29000 ms'; PayloadFormatVersion 2.0 is 'Unsupported PayloadFormatVersion: 2.0'", async () => {
  const max = await integration({ TimeoutInMillis: 29000 });
  expect(max.TimeoutInMillis).toBe(29000);
  expectError(
    await failure(integration({ TimeoutInMillis: 29001 })),
    AwsInvalidInputError,
    invalid("Timeout should be between 50 ms and 29000 ms"),
  );
  expectError(
    await failure(integration({ PayloadFormatVersion: "2.0" })),
    AwsInvalidInputError,
    invalid("Unsupported PayloadFormatVersion: 2.0"),
  );
});

test("a WebSocket API's RequestParameters map integration.request.{location}.{name} keys to values, and an HTTP API's <action>:<location> key is 'Invalid mapping expression specified: ...'", async () => {
  const RequestParameters = { "integration.request.header.x": "'v'" };
  const created = await integration({
    IntegrationType: "HTTP",
    IntegrationUri: URL,
    IntegrationMethod: "POST",
    RequestParameters,
  });
  expect(created.RequestParameters).toEqual(RequestParameters);
  expectError(
    await failure(
      integration({
        IntegrationType: "HTTP",
        IntegrationUri: URL,
        IntegrationMethod: "POST",
        RequestParameters: { "overwrite:path": "/x" },
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Invalid mapping expression specified: Validation Result: warnings : [], errors : [{errors}]",
    ),
  );
});

test("UpdateIntegration changes a WebSocket API's integration from MOCK to HTTP and then to HTTP_PROXY, which drops its IntegrationResponseSelectionExpression; a RequestTemplates entry with an empty value removes that entry", async () => {
  const { IntegrationId } = await integration({});
  const http = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    IntegrationType: "HTTP",
    IntegrationUri: URL,
    IntegrationMethod: "POST",
    RequestTemplates: { "a/b": "x", "c/d": "y" },
  });
  expect(http.IntegrationType).toBe("HTTP");
  expect(http.IntegrationResponseSelectionExpression).toBe(
    "${integration.response.statuscode}",
  );
  const proxy = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    IntegrationType: "HTTP_PROXY",
    RequestTemplates: { "a/b": "" },
  });
  expect(proxy.IntegrationType).toBe("HTTP_PROXY");
  expect(proxy.IntegrationResponseSelectionExpression).toBeUndefined();
  expect(proxy.RequestTemplates).toEqual({ "c/d": "y" });
});
