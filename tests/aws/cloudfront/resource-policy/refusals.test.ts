import { STS } from "@aws-sdk/client-sts";
import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region } from "../helpers.ts";
import { missingId } from "../vpc-origin/helpers.ts";
import { cloudfront, failure, invalidArgument, policy } from "./helpers.ts";

const account = async () =>
  (await new STS({ region, credentials }).getCallerIdentity({})).Account!;

test("PutResourcePolicy and DeleteResourcePolicy refuse the ARN of a resource that isn't a VPC origin with InvalidArgument 'The specified resource type isn't valid. Specify a VPC origin and try again.', and GetResourcePolicy with 'The ResourceArn parameter is required. Specify a valid ARN and try again.'", async () => {
  const id = await account();
  for (const ResourceArn of [
    `arn:aws:cloudfront::${id}:distribution/EDFDVBD6EXAMPLE`,
    `arn:aws:cloudfront::${id}:anycast-ip-list/aip_EXAMPLE`,
    `arn:aws:cloudfront::${id}:realtime-log-config/bp-example`,
  ]) {
    expectError(
      await failure(() =>
        cloudfront.putResourcePolicy({
          ResourceArn,
          PolicyDocument: policy(ResourceArn),
        }),
      ),
      AwsInvalidInputError,
      invalidArgument(
        "The specified resource type isn't valid. Specify a VPC origin and try again.",
      ),
    );
    expectError(
      await failure(() => cloudfront.deleteResourcePolicy({ ResourceArn })),
      AwsInvalidInputError,
      invalidArgument(
        "The specified resource type isn't valid. Specify a VPC origin and try again.",
      ),
    );
    expectError(
      await failure(() => cloudfront.getResourcePolicy({ ResourceArn })),
      AwsInvalidInputError,
      invalidArgument(
        "The ResourceArn parameter is required. Specify a valid ARN and try again.",
      ),
    );
  }
});

test("PutResourcePolicy, GetResourcePolicy and DeleteResourcePolicy refuse a ResourceArn that isn't an ARN with InvalidArgument 'ARNs must start with 'arn:''", async () => {
  const ResourceArn = "vo_EXAMPLE";
  const entry = invalidArgument("ARNs must start with 'arn:'");
  expectError(
    await failure(() =>
      cloudfront.putResourcePolicy({ ResourceArn, PolicyDocument: "{}" }),
    ),
    AwsInvalidInputError,
    entry,
  );
  expectError(
    await failure(() => cloudfront.getResourcePolicy({ ResourceArn })),
    AwsInvalidInputError,
    entry,
  );
  expectError(
    await failure(() => cloudfront.deleteResourcePolicy({ ResourceArn })),
    AwsInvalidInputError,
    entry,
  );
});

test("PutResourcePolicy, GetResourcePolicy and DeleteResourcePolicy of a VPC origin that doesn't exist give EntityNotFound 404 'The specified resource doesn't exist. Update your request and try again.'", async () => {
  const ResourceArn = `arn:aws:cloudfront::${await account()}:vpcorigin/${missingId}`;
  const entry = {
    kind: "not found",
    code: "EntityNotFound",
    status: 404,
    message:
      "The specified resource doesn't exist. Update your request and try again.",
  };
  expectError(
    await failure(() =>
      cloudfront.putResourcePolicy({
        ResourceArn,
        PolicyDocument: policy(ResourceArn),
      }),
    ),
    AwsNotFoundError,
    entry,
  );
  expectError(
    await failure(() => cloudfront.getResourcePolicy({ ResourceArn })),
    AwsNotFoundError,
    entry,
  );
  expectError(
    await failure(() => cloudfront.deleteResourcePolicy({ ResourceArn })),
    AwsNotFoundError,
    entry,
  );
});

test("PutResourcePolicy without PolicyDocument is refused with MalformedXML 400, and each call without ResourceArn with InvalidArgument 'Resource should not be null'", async () => {
  const ResourceArn = `arn:aws:cloudfront::${await account()}:vpcorigin/${missingId}`;
  const malformed = (member: string) => ({
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message: `1 validation error detected: Value null at '${member}' failed to satisfy constraint: Member must not be null`,
  });
  expectError(
    await failure(() => cloudfront.putResourcePolicy({ ResourceArn } as never)),
    AwsInvalidInputError,
    malformed("policyDocument"),
  );
  for (const call of [
    () => cloudfront.putResourcePolicy({ PolicyDocument: "{}" } as never),
    () => cloudfront.getResourcePolicy({} as never),
    () => cloudfront.deleteResourcePolicy({} as never),
  ]) {
    expectError(
      await failure(call),
      AwsInvalidInputError,
      invalidArgument("Resource should not be null"),
    );
  }
});

test("each call made by a user without CloudFront permissions is refused with AccessDenied 403 that names the call's action", async () => {
  // The default user of .env has no CloudFront permissions.
  const plain = new CloudFront({ region });
  const ResourceArn = `arn:aws:cloudfront::${await account()}:vpcorigin/${missingId}`;
  const calls = {
    PutResourcePolicy: () =>
      plain.putResourcePolicy({
        ResourceArn,
        PolicyDocument: policy(ResourceArn),
      }),
    GetResourcePolicy: () => plain.getResourcePolicy({ ResourceArn }),
    DeleteResourcePolicy: () => plain.deleteResourcePolicy({ ResourceArn }),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call);
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
    });
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action} on resource: ${ResourceArn}`,
    );
  }
});
