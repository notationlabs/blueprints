import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apis, failure, withoutMetadata } from "../helpers.ts";
import { apigw, httpProxy, missingRole, retrying } from "./helpers.ts";

const create = apis();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-update"))).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateIntegration with the values of an existing integration makes another integration with a new ID", async () => {
  const first = withoutMetadata(
    await httpProxy(ApiId, { Description: "same" }),
  );
  const second = withoutMetadata(
    await httpProxy(ApiId, { Description: "same" }),
  );
  expect(second.IntegrationId).not.toBe(first.IntegrationId);
  expect({ ...second, IntegrationId: first.IntegrationId }).toEqual(first);
});

test("UpdateIntegration changes only the members it is sent, answers the whole integration, and GetIntegration reads the change at once", async () => {
  const created = withoutMetadata(
    await httpProxy(ApiId, {
      Description: "before",
      TimeoutInMillis: 1000,
      RequestParameters: { "overwrite:path": "/x" },
    }),
  );
  const updated = withoutMetadata(
    await apigw.updateIntegration({
      ApiId,
      IntegrationId: created.IntegrationId!,
      Description: "after",
    }),
  );
  expect(updated).toEqual({ ...created, Description: "after" });
  const read = withoutMetadata(
    await apigw.getIntegration({
      ApiId,
      IntegrationId: created.IntegrationId!,
    }),
  );
  expect(read).toEqual(updated);
});

test("UpdateIntegration adds the RequestParameters entries it is sent and keeps the others; an entry with an empty value removes that entry; an empty map changes nothing", async () => {
  const { IntegrationId } = await httpProxy(ApiId, {
    RequestParameters: { "overwrite:path": "/x", "append:header.a": "b" },
  });
  const added = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    RequestParameters: { "remove:header.c": "''" },
  });
  expect(added.RequestParameters).toEqual({
    "overwrite:path": "/x",
    "append:header.a": "b",
    "remove:header.c": "''",
  });
  const removed = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    RequestParameters: { "overwrite:path": "" },
  });
  expect(removed.RequestParameters).toEqual({
    "append:header.a": "b",
    "remove:header.c": "''",
  });
  const unchanged = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    RequestParameters: {},
  });
  expect(unchanged.RequestParameters).toEqual(removed.RequestParameters);
  await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    RequestParameters: { "append:header.a": "", "remove:header.c": "" },
  });
  const read = await apigw.getIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
  });
  expect(read.RequestParameters).toBeUndefined();
});

test("UpdateIntegration with an empty Description or CredentialsArn removes it, and with an empty IntegrationMethod or IntegrationUri is refused", async () => {
  const { IntegrationId } = await httpProxy(ApiId, {
    Description: "d",
    CredentialsArn: await missingRole(),
  });
  const updated = await apigw.updateIntegration({
    ApiId,
    IntegrationId: IntegrationId!,
    Description: "",
    CredentialsArn: "",
  });
  expect(updated.Description).toBeUndefined();
  expect(updated.CredentialsArn).toBeUndefined();
  expectError(
    await failure(
      apigw.updateIntegration({
        ApiId,
        IntegrationId: IntegrationId!,
        IntegrationMethod: "" as never,
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Invalid HttpMethod specified. Valid options are GET,PUT,POST,DELETE,PATCH,OPTIONS,HEAD,ANY",
    ),
  );
  expectError(
    await failure(
      apigw.updateIntegration({
        ApiId,
        IntegrationId: IntegrationId!,
        IntegrationUri: "",
      }),
    ),
    AwsInvalidInputError,
    invalid("Invalid integration URI specified"),
  );
});

test("UpdateIntegration changes an HTTP API's integration from HTTP_PROXY to AWS_PROXY, keeping the members it isn't sent, and refuses a type that HTTP APIs don't support", async () => {
  const created = await httpProxy(ApiId);
  const FunctionArn = "arn:aws:lambda:eu-north-1:111111111111:function:x";
  const updated = await apigw.updateIntegration({
    ApiId,
    IntegrationId: created.IntegrationId!,
    IntegrationType: "AWS_PROXY",
    IntegrationUri: FunctionArn,
  });
  expect(updated.IntegrationType).toBe("AWS_PROXY");
  expect(updated.IntegrationUri).toBe(FunctionArn);
  expect(updated.IntegrationMethod).toBe("GET");
  expect(updated.PayloadFormatVersion).toBe("1.0");
  expectError(
    await failure(
      apigw.updateIntegration({
        ApiId,
        IntegrationId: created.IntegrationId!,
        IntegrationType: "MOCK",
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Currently, an API with a protocol type of HTTP may only be associated with proxy integrations (AWS_PROXY, HTTP_PROXY)",
    ),
  );
});
