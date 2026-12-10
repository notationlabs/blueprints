import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { apiArn, apigw, failure, region } from "../helpers.ts";
import { apiFactory } from "./helpers.ts";

// tags.test.ts proves that TagResource, UntagResource and GetTags take
// `arn:aws:apigateway:{region}::/apis/{ApiId}`. This file shows that they
// take no other form of it. The test guard lets only reads name an ARN of
// another form, so the test reads with GetTags.

const { createApi } = apiFactory();
let ApiId: string;

beforeAll(async () => {
  ApiId = (await createApi("arn", { Tags: { a: "1" } })).ApiId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "BadRequestException",
  status: 400,
  message,
});

test("GetTags takes the API's ARN only as arn:aws:apigateway:{region}::/apis/{ApiId}: another region is BadRequestException 400 'Invalid input resource arn: expected region {region}', a trailing slash or /restapis/ 'Invalid input resource arn', the account ID in the ARN AccessDeniedException 403, and the ID in upper case NotFoundException 404", async () => {
  expect((await apigw.getTags({ ResourceArn: apiArn(ApiId) })).Tags).toEqual({
    a: "1",
  });
  const otherRegion = region === "eu-west-1" ? "eu-north-1" : "eu-west-1";
  expectError(
    await failure(
      apigw.getTags({
        ResourceArn: `arn:aws:apigateway:${otherRegion}::/apis/${ApiId}`,
      }),
    ),
    AwsInvalidInputError,
    invalid(`Invalid input resource arn: expected region ${region}`),
  );
  for (const ResourceArn of [
    `${apiArn(ApiId)}/`,
    `arn:aws:apigateway:${region}::/restapis/${ApiId}`,
  ]) {
    expectError(
      await failure(apigw.getTags({ ResourceArn })),
      AwsInvalidInputError,
      invalid("Invalid input resource arn"),
    );
  }
  const { Account } = await new STSClient({ region }).send(
    new GetCallerIdentityCommand({}),
  );
  const withAccount = `arn:aws:apigateway:${region}:${Account}:/apis/${ApiId}`;
  expectError(
    await failure(apigw.getTags({ ResourceArn: withAccount })),
    AwsPermissionError,
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 403,
      message: `User: {principal} is not authorized to perform: apigateway:GET on resource: arn:aws:apigateway:${region}::${withAccount} because no identity-based policy allows the apigateway:GET action`,
    },
  );
  expectError(
    await failure(apigw.getTags({ ResourceArn: apiArn(ApiId.toUpperCase()) })),
    AwsNotFoundError,
    {
      kind: "not found",
      code: "NotFoundException",
      status: 404,
      message: "Resource was not found",
    },
  );
});
