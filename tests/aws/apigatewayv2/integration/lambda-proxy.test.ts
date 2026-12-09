import { beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { destroyFunction } from "../../lambda/helpers.ts";
import { apis, failure, invocationUri, withoutMetadata } from "../helpers.ts";
import {
  apigw,
  lambdaFunction,
  lambdaProxy,
  missingRole,
  otherAccountRole,
  retrying,
} from "./helpers.ts";

const create = apis();
const fn = lambdaFunction("integ-lambda");
let ApiId: string;

beforeAll(async () => {
  ApiId = (await retrying(() => create("integ-lambda"))).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("CreateIntegration of an HTTP API's AWS_PROXY integration with a function ARN and PayloadFormatVersion 2.0 answers the integration with ConnectionType INTERNET, IntegrationMethod POST and TimeoutInMillis 30000, and GetIntegration reads the same at once", async () => {
  const { FunctionArn } = fn();
  const created = withoutMetadata(await lambdaProxy(ApiId, FunctionArn));
  expect(created).toEqual({
    ConnectionType: "INTERNET",
    IntegrationId: expect.stringMatching(/^[a-z0-9]{7}$/),
    IntegrationMethod: "POST",
    IntegrationType: "AWS_PROXY",
    IntegrationUri: FunctionArn,
    PayloadFormatVersion: "2.0",
    TimeoutInMillis: 30000,
  });
  const read = withoutMetadata(
    await apigw.getIntegration({
      ApiId,
      IntegrationId: created.IntegrationId!,
    }),
  );
  expect(read).toEqual(created);
});

test("an HTTP API's AWS_PROXY integration takes a function ARN, a qualified function ARN or a Lambda invocation URI, and keeps each as it was sent; IntegrationMethod GET is kept too", async () => {
  const { FunctionArn } = fn();
  for (const uri of [
    FunctionArn,
    `${FunctionArn}:$LATEST`,
    invocationUri(FunctionArn),
  ]) {
    const { IntegrationId } = await lambdaProxy(ApiId, uri);
    const read = await apigw.getIntegration({
      ApiId,
      IntegrationId: IntegrationId!,
    });
    expect(read.IntegrationUri).toBe(uri);
  }
  const get = await lambdaProxy(ApiId, FunctionArn, {
    IntegrationMethod: "GET",
  });
  expect(get.IntegrationMethod).toBe("GET");
});

test("an HTTP API's AWS_PROXY integration without PayloadFormatVersion is BadRequestException 400 'PayloadFormatVersion is a required parameter for integration'; 1.0 is accepted and 3.0 is 'Unsupported PayloadFormatVersion: 3.0'", async () => {
  const { FunctionArn } = fn();
  expectError(
    await failure(
      lambdaProxy(ApiId, FunctionArn, { PayloadFormatVersion: undefined }),
    ),
    AwsInvalidInputError,
    invalid("PayloadFormatVersion is a required parameter for integration"),
  );
  const v1 = await lambdaProxy(ApiId, FunctionArn, {
    PayloadFormatVersion: "1.0",
  });
  expect(v1.PayloadFormatVersion).toBe("1.0");
  expectError(
    await failure(
      lambdaProxy(ApiId, FunctionArn, { PayloadFormatVersion: "3.0" as never }),
    ),
    AwsInvalidInputError,
    invalid("Unsupported PayloadFormatVersion: 3.0"),
  );
});

test("an AWS_PROXY integration without IntegrationUri is 'Invalid integration URI specified', one with a function's name or a word is 'Invalid ARN specified in the request', and one with the ARN of a function that doesn't exist is accepted", async () => {
  const { FunctionArn, FunctionName } = fn();
  expectError(
    await failure(
      lambdaProxy(ApiId, FunctionArn, { IntegrationUri: undefined }),
    ),
    AwsInvalidInputError,
    invalid("Invalid integration URI specified"),
  );
  for (const uri of [FunctionName, "not-an-arn"]) {
    expectError(
      await failure(lambdaProxy(ApiId, uri)),
      AwsInvalidInputError,
      invalid("Invalid ARN specified in the request"),
    );
  }
  const missing = `${FunctionArn}-missing`;
  const { IntegrationUri } = await lambdaProxy(ApiId, missing);
  expect(IntegrationUri).toBe(missing);
});

test("CredentialsArn of a role that doesn't exist is accepted and kept; one that isn't an ARN, or arn:aws:iam::*:user/*, is 'Invalid role ARN'; a role of another account is AccessDeniedException 403 'Cross-account pass role is not allowed.'", async () => {
  const { FunctionArn } = fn();
  const role = await missingRole();
  const { CredentialsArn } = await lambdaProxy(ApiId, FunctionArn, {
    CredentialsArn: role,
  });
  expect(CredentialsArn).toBe(role);
  for (const value of ["nope", "arn:aws:iam::*:user/*"]) {
    expectError(
      await failure(lambdaProxy(ApiId, FunctionArn, { CredentialsArn: value })),
      AwsInvalidInputError,
      invalid("Invalid role ARN"),
    );
  }
  expectError(
    await failure(
      lambdaProxy(ApiId, FunctionArn, { CredentialsArn: otherAccountRole }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "AccessDeniedException",
      status: 403,
      message: "Cross-account pass role is not allowed.",
    },
  );
});

test("an HTTP API's TimeoutInMillis of 50 and of 30000 are accepted; 49 and 30001 are 'Timeout should be between 50 ms and 30000 ms' on CreateIntegration and UpdateIntegration", async () => {
  const { FunctionArn } = fn();
  const low = await lambdaProxy(ApiId, FunctionArn, { TimeoutInMillis: 50 });
  expect(low.TimeoutInMillis).toBe(50);
  const high = await apigw.updateIntegration({
    ApiId,
    IntegrationId: low.IntegrationId!,
    TimeoutInMillis: 30000,
  });
  expect(high.TimeoutInMillis).toBe(30000);
  const message = "Timeout should be between 50 ms and 30000 ms";
  for (const TimeoutInMillis of [49, 30001]) {
    expectError(
      await failure(lambdaProxy(ApiId, FunctionArn, { TimeoutInMillis })),
      AwsInvalidInputError,
      invalid(message),
    );
    expectError(
      await failure(
        apigw.updateIntegration({
          ApiId,
          IntegrationId: low.IntegrationId!,
          TimeoutInMillis,
        }),
      ),
      AwsInvalidInputError,
      invalid(message),
    );
  }
});

// Runs last, since it deletes the file's function.
test("deleting the Lambda function leaves its integration as it was, and UpdateIntegration still changes it", async () => {
  const { FunctionArn, FunctionName } = fn();
  const created = withoutMetadata(await lambdaProxy(ApiId, FunctionArn));
  await destroyFunction(FunctionName);
  const read = withoutMetadata(
    await apigw.getIntegration({
      ApiId,
      IntegrationId: created.IntegrationId!,
    }),
  );
  expect(read).toEqual(created);
  const updated = await apigw.updateIntegration({
    ApiId,
    IntegrationId: created.IntegrationId!,
    Description: "after",
  });
  expect(updated.Description).toBe("after");
  expect(updated.IntegrationUri).toBe(FunctionArn);
});
