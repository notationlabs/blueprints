import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/apigatewayv2/index.ts";
import { expectError } from "../../../helpers.ts";
import { missingApiId } from "../guard.ts";
import { apiArn, apigw, failure } from "../helpers.ts";

const notFound = (message: string) => ({
  kind: "not found",
  code: "NotFoundException",
  status: 404,
  message,
});

test("GetApi, UpdateApi, DeleteApi and DeleteCorsConfiguration of an API that doesn't exist are NotFoundException 404 'Invalid API identifier specified {account}:{ApiId}'", async () => {
  const entry = notFound("Invalid API identifier specified {account}:{ApiId}");
  const ApiId = missingApiId;
  for (const call of [
    () => apigw.getApi({ ApiId }),
    () => apigw.updateApi({ ApiId, Description: "x" }),
    () => apigw.deleteApi({ ApiId }),
    () => apigw.deleteCorsConfiguration({ ApiId }),
  ]) {
    const error = await failure(call());
    expectError(error, AwsNotFoundError, entry);
    expect(error.message).toMatch(
      /^Invalid API identifier specified \d{12}:zzzzzzzzzz$/,
    );
  }
});

test("GetTags, TagResource and UntagResource of the ARN of an API that doesn't exist are NotFoundException 404 'Resource was not found'", async () => {
  const entry = notFound("Resource was not found");
  const ResourceArn = apiArn(missingApiId);
  for (const call of [
    () => apigw.getTags({ ResourceArn }),
    () => apigw.tagResource({ ResourceArn, Tags: { a: "1" } }),
    () => apigw.untagResource({ ResourceArn, TagKeys: ["a"] }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, entry);
  }
});

test("GetTags of an ARN that isn't an API Gateway resource's is BadRequestException 'Invalid input resource arn'", async () => {
  const error = await failure(
    apigw.getTags({ ResourceArn: "arn:aws:apigateway:eu-north-1::/nope" }),
  );
  expectError(error, AwsInvalidInputError, {
    kind: "invalid input",
    code: "BadRequestException",
    status: 400,
    message: "Invalid input resource arn",
  });
});
