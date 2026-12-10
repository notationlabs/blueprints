import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure, withoutMetadata } from "../helpers.ts";
import { URL, apigw, httpProxy, retrying } from "./helpers.ts";

// The HTTP_PROXY integrations of this file name a public URL. A program can
// create them without a backend, and the tests never call them.

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-http"))).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("an HTTP API's HTTP_PROXY integration with IntegrationMethod and PayloadFormatVersion 1.0 answers ConnectionType INTERNET and TimeoutInMillis 30000; without IntegrationMethod it is 'HttpMethod parameter method must be specified for integrationType HTTPPROXY'", async () => {
  const created = withoutMetadata(
    await httpProxy(ApiId, { IntegrationMethod: "ANY" }),
  );
  expect(created).toEqual({
    ConnectionType: "INTERNET",
    IntegrationId: expect.any(String),
    IntegrationMethod: "ANY",
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: URL,
    PayloadFormatVersion: "1.0",
    TimeoutInMillis: 30000,
  });
  expectError(
    await failure(httpProxy(ApiId, { IntegrationMethod: undefined })),
    AwsInvalidInputError,
    invalid(
      "HttpMethod parameter method must be specified for integrationType HTTPPROXY",
    ),
  );
});

test("an HTTP_PROXY integration refuses IntegrationMethod FOO with 'Invalid HttpMethod specified. Valid options are GET,PUT,POST,DELETE,PATCH,OPTIONS,HEAD,ANY', a URL without a scheme with 'Invalid HTTP endpoint specified for URI', no PayloadFormatVersion with 'PayloadFormatVersion is a required parameter for integration', and 2.0 with 'PayloadFormatVersion 2.0 is not supported for integration of type HTTP_PROXY'", async () => {
  expectError(
    await failure(httpProxy(ApiId, { IntegrationMethod: "FOO" as never })),
    AwsInvalidInputError,
    invalid(
      "Invalid HttpMethod specified. Valid options are GET,PUT,POST,DELETE,PATCH,OPTIONS,HEAD,ANY",
    ),
  );
  expectError(
    await failure(httpProxy(ApiId, { IntegrationUri: "example.com" })),
    AwsInvalidInputError,
    invalid("Invalid HTTP endpoint specified for URI"),
  );
  expectError(
    await failure(httpProxy(ApiId, { PayloadFormatVersion: undefined })),
    AwsInvalidInputError,
    invalid("PayloadFormatVersion is a required parameter for integration"),
  );
  expectError(
    await failure(httpProxy(ApiId, { PayloadFormatVersion: "2.0" })),
    AwsInvalidInputError,
    invalid(
      "PayloadFormatVersion 2.0 is not supported for integration of type HTTP_PROXY",
    ),
  );
});

test("an HTTP API refuses the integration types AWS, HTTP and MOCK with 'Currently, an API with a protocol type of HTTP may only be associated with proxy integrations (AWS_PROXY, HTTP_PROXY)'", async () => {
  for (const type of ["AWS", "HTTP", "MOCK"]) {
    expectError(
      await failure(
        httpProxy(ApiId, {
          IntegrationType: type as never,
        }),
      ),
      AwsInvalidInputError,
      invalid(
        "Currently, an API with a protocol type of HTTP may only be associated with proxy integrations (AWS_PROXY, HTTP_PROXY)",
      ),
    );
  }
});

test("an HTTP API refuses RequestTemplates, TemplateSelectionExpression and ContentHandlingStrategy, and accepts PassthroughBehavior, and TlsConfig on an INTERNET connection, without keeping them", async () => {
  expectError(
    await failure(
      httpProxy(ApiId, { RequestTemplates: { "application/json": "{}" } }),
    ),
    AwsInvalidInputError,
    invalid(
      "Currently, transformation templates are not supported for APIs with a protocol type of HTTP",
    ),
  );
  expectError(
    await failure(
      httpProxy(ApiId, { TemplateSelectionExpression: "\\$default" }),
    ),
    AwsInvalidInputError,
    invalid(
      "Currently, transformation templates are not supported for APIs with a protocol type of HTTP. Therefore, this applies to the associated TemplateSelectionExpression as well.",
    ),
  );
  expectError(
    await failure(
      httpProxy(ApiId, { ContentHandlingStrategy: "CONVERT_TO_TEXT" }),
    ),
    AwsInvalidInputError,
    invalid(
      "Currently, a ContentHandlingStrategy is not supported for APIs with a protocol type of HTTP",
    ),
  );
  const created = await httpProxy(ApiId, {
    PassthroughBehavior: "NEVER",
    TlsConfig: { ServerNameToVerify: "example.com" },
  });
  const read = await apigw.getIntegration({
    ApiId,
    IntegrationId: created.IntegrationId!,
  });
  expect(read.PassthroughBehavior).toBeUndefined();
  expect(read.TlsConfig).toBeUndefined();
});

test("an HTTP API refuses ConnectionType VPC_LINK without ConnectionId, a ConnectionId of a VPC link that doesn't exist, and a ConnectionId on an INTERNET connection", async () => {
  expectError(
    await failure(httpProxy(ApiId, { ConnectionType: "VPC_LINK" })),
    AwsInvalidInputError,
    invalid(
      "ConnectionId must be set to vpcLinkId for ConnectionType VPC_LINK",
    ),
  );
  expectError(
    await failure(
      httpProxy(ApiId, {
        ConnectionType: "VPC_LINK",
        ConnectionId: "abc123",
        IntegrationUri:
          "arn:aws:elasticloadbalancing:eu-north-1:123456789012:listener/app/x/1234567890abcdef/1234567890abcdef",
      }),
    ),
    AwsInvalidInputError,
    invalid("Vpc link abc123 was not found in account {AccountId}"),
  );
  expectError(
    await failure(httpProxy(ApiId, { ConnectionId: "abc123" })),
    AwsInvalidInputError,
    invalid("INTERNET ConnectionType does not support connection ids."),
  );
});

test("an HTTP_PROXY integration keeps RequestParameters of the form <action>:<location> and refuses another action with 'Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid Request Actioned Parameter destination specified: {key}]'", async () => {
  const RequestParameters = {
    "overwrite:path": "/x",
    "append:header.a": "b",
    "remove:querystring.q": "''",
  };
  const created = await httpProxy(ApiId, { RequestParameters });
  expect(created.RequestParameters).toEqual(RequestParameters);
  expectError(
    await failure(
      httpProxy(ApiId, { RequestParameters: { "frobnicate:path": "/x" } }),
    ),
    AwsInvalidInputError,
    invalid(
      "Invalid mapping expression specified: Validation Result: warnings : [], errors : [Invalid Request Actioned Parameter destination specified: frobnicate:path]",
    ),
  );
});

test("a Description of 1025 characters is accepted and kept whole, although the API model limits it to 1024", async () => {
  const Description = "x".repeat(1025);
  const created = await httpProxy(ApiId, { Description });
  const read = await apigw.getIntegration({
    ApiId,
    IntegrationId: created.IntegrationId!,
  });
  expect(read.Description).toBe(Description);
});
