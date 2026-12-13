import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, policies, withoutMetadata } from "./helpers.ts";

const create = policies();

const invalid = {
  code: "InvalidIfMatchVersion",
  kind: "invalid input",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};
const stale = {
  code: "PreconditionFailed",
  kind: "refused",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions for this operation.",
};

test("UpdateOriginRequestPolicy and DeleteOriginRequestPolicy without If-Match, or with one that is no version of the policy, are refused with InvalidIfMatchVersion 400 and change nothing", async () => {
  const created = await create({ Comment: "before" });
  const { Id, OriginRequestPolicyConfig } = created.OriginRequestPolicy!;
  const before = withoutMetadata(
    await cloudfront.getOriginRequestPolicy({ Id }),
  );
  for (const IfMatch of [undefined, "E123"]) {
    expectError(
      await failure(
        cloudfront.updateOriginRequestPolicy({
          Id,
          ...(IfMatch && { IfMatch }),
          OriginRequestPolicyConfig: {
            ...OriginRequestPolicyConfig!,
            Comment: "after",
          },
        }),
      ),
      AwsInvalidInputError,
      invalid,
    );
    expectError(
      await failure(
        cloudfront.deleteOriginRequestPolicy({
          Id,
          ...(IfMatch && { IfMatch }),
        }),
      ),
      AwsInvalidInputError,
      invalid,
    );
  }
  // CloudFront checks If-Match before the config.
  expectError(
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id,
        OriginRequestPolicyConfig: {
          ...OriginRequestPolicyConfig!,
          Name: "a b",
        },
      }),
    ),
    AwsInvalidInputError,
    invalid,
  );
  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicy({ Id })),
  ).toEqual(before);
});

test("UpdateOriginRequestPolicy and DeleteOriginRequestPolicy with the ETag of an earlier version are refused with PreconditionFailed 412 and change nothing", async () => {
  const created = await create({ Comment: "first" });
  const { Id, OriginRequestPolicyConfig } = created.OriginRequestPolicy!;
  await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: created.ETag,
    OriginRequestPolicyConfig: {
      ...OriginRequestPolicyConfig!,
      Comment: "second",
    },
  });
  const before = withoutMetadata(
    await cloudfront.getOriginRequestPolicy({ Id }),
  );

  expectError(
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id,
        IfMatch: created.ETag,
        OriginRequestPolicyConfig: {
          ...OriginRequestPolicyConfig!,
          Comment: "third",
        },
      }),
    ),
    AwsPreconditionError,
    stale,
  );
  expectError(
    await failure(
      cloudfront.deleteOriginRequestPolicy({ Id, IfMatch: created.ETag }),
    ),
    AwsPreconditionError,
    stale,
  );
  expect(
    withoutMetadata(await cloudfront.getOriginRequestPolicy({ Id })),
  ).toEqual(before);

  // A request with an invalid config and an earlier ETag is refused for the
  // config: CloudFront checks the config before it compares the version.
  const refused = await failure(
    cloudfront.updateOriginRequestPolicy({
      Id,
      IfMatch: created.ETag,
      OriginRequestPolicyConfig: { ...OriginRequestPolicyConfig!, Name: "a b" },
    }),
  );
  expect(refused.code).toBe("InvalidArgument");
});
