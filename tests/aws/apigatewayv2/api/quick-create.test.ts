import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { beforeAll, expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apigw, failure, region } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

const { createApi, refusedCreate } = apiFactory();

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

let account: string;

beforeAll(async () => {
  const sts = new STSClient({ region });
  account = (await sts.send(new GetCallerIdentityCommand({}))).Account!;
});

// The ARN of a role of the test account. CreateApi and UpdateApi don't check
// that the role exists, so the tests don't make one.
const role = (name: string) => `arn:aws:iam::${account}:role/${name}`;

test("CreateApi of an HTTP API with Target, RouteKey and CredentialsArn also makes an HTTP_PROXY integration, a route to it and a $default stage that deploys itself, each ApiGatewayManaged; the API's own answer doesn't show them", async () => {
  const created = await createApi("quick", {
    Target: "https://example.com",
    RouteKey: "GET /x",
    CredentialsArn: role("bp-quick"),
  });
  expect(created).not.toHaveProperty("Target");
  const ApiId = created.ApiId!;
  const { Items: integrations } = await apigw.getIntegrations({ ApiId });
  expect(integrations).toEqual([
    {
      ApiGatewayManaged: true,
      ConnectionType: "INTERNET",
      CredentialsArn: role("bp-quick"),
      IntegrationId: integrations![0]!.IntegrationId,
      IntegrationMethod: "ANY",
      IntegrationType: "HTTP_PROXY",
      IntegrationUri: "https://example.com",
      PayloadFormatVersion: "1.0",
      TimeoutInMillis: 30000,
    },
  ]);
  const { Items: routes } = await apigw.getRoutes({ ApiId });
  expect(routes).toEqual([
    {
      ApiGatewayManaged: true,
      ApiKeyRequired: false,
      AuthorizationType: "NONE",
      RouteId: routes![0]!.RouteId,
      RouteKey: "GET /x",
      Target: `integrations/${integrations![0]!.IntegrationId}`,
    },
  ]);
  const { Items: stages } = await apigw.getStages({ ApiId });
  expect(stages).toHaveLength(1);
  expect(stages![0]).toMatchObject({
    StageName: "$default",
    ApiGatewayManaged: true,
    AutoDeploy: true,
  });
});

test("UpdateApi's Target and CredentialsArn change the quick create integration, and a RouteKey other than the route's is BadRequestException 'The RouteKey cannot be modified for an API created via quick create'", async () => {
  const { ApiId } = await createApi("quick-update", {
    Target: "https://example.com",
    RouteKey: "GET /x",
  });
  await apigw.updateApi({
    ApiId: ApiId!,
    Target: "https://example.org",
    CredentialsArn: role("bp-other"),
  });
  const [integration] = (await apigw.getIntegrations({ ApiId: ApiId! })).Items!;
  expect(integration).toMatchObject({
    IntegrationUri: "https://example.org",
    CredentialsArn: role("bp-other"),
  });
  expectError(
    await failure(apigw.updateApi({ ApiId: ApiId!, RouteKey: "POST /y" })),
    AwsInvalidInputError,
    invalid(
      "The RouteKey cannot be modified for an API created via quick create",
    ),
  );
  const [route] = (await apigw.getRoutes({ ApiId: ApiId! })).Items!;
  expect(route!.RouteKey).toBe("GET /x");
});

test("UpdateApi with Target on an HTTP API made without quick create makes a $default route and its integration", async () => {
  const { ApiId } = await createApi("quick-later");
  expect((await apigw.getRoutes({ ApiId: ApiId! })).Items).toEqual([]);
  await apigw.updateApi({ ApiId: ApiId!, Target: "https://example.org" });
  const [integration] = (await apigw.getIntegrations({ ApiId: ApiId! })).Items!;
  expect(integration).toMatchObject({
    IntegrationType: "HTTP_PROXY",
    IntegrationUri: "https://example.org",
  });
  const { Items: routes } = await apigw.getRoutes({ ApiId: ApiId! });
  expect(routes).toMatchObject([
    {
      RouteKey: "$default",
      Target: `integrations/${integration!.IntegrationId}`,
    },
  ]);
});

test("RouteKey or CredentialsArn without Target is BadRequestException 'Target is a required property in this context', and a Target that is neither a URL nor a function ARN 'Target only supports HTTP Proxy or Lambda Proxy'", async () => {
  const required = invalid("Target is a required property in this context");
  expectError(
    await refusedCreate({
      Name: "bp-route-key",
      ProtocolType: "HTTP",
      RouteKey: "GET /x",
    }),
    AwsInvalidInputError,
    required,
  );
  expectError(
    await refusedCreate({
      Name: "bp-credentials",
      ProtocolType: "HTTP",
      CredentialsArn: role("bp-quick"),
    }),
    AwsInvalidInputError,
    required,
  );
  expectError(
    await refusedCreate({
      Name: "bp-bad-target",
      ProtocolType: "HTTP",
      Target: "not a url",
    }),
    AwsInvalidInputError,
    invalid("Target only supports HTTP Proxy or Lambda Proxy"),
  );
});

test("CreateApi of a WebSocket API with Target ignores it: the API has no route, integration or stage", async () => {
  const { ApiId } = await createApi("quick-ws", {
    ProtocolType: "WEBSOCKET",
    RouteSelectionExpression: "$request.body.action",
    Target: "https://example.com",
  });
  expect((await apigw.getRoutes({ ApiId: ApiId! })).Items).toEqual([]);
  expect((await apigw.getIntegrations({ ApiId: ApiId! })).Items).toEqual([]);
  expect((await apigw.getStages({ ApiId: ApiId! })).Items).toEqual([]);
});

test("a CredentialsArn of another account's role is AccessDeniedException 403 'Cross-account pass role is not allowed.'", async () => {
  const error = await refusedCreate({
    Name: "bp-cross-account",
    ProtocolType: "HTTP",
    Target: "https://example.com",
    CredentialsArn: "arn:aws:iam::123456789012:role/bp-quick",
  });
  expect(error).toBeInstanceOf(AwsError);
  expect({
    code: error.code,
    status: error.status,
    message: error.message,
  }).toEqual({
    code: "AccessDeniedException",
    status: 403,
    message: "Cross-account pass role is not allowed.",
  });
});
