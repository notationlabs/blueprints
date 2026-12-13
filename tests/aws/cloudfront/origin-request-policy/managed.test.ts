import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { ALL_VIEWER, cloudfront, failure } from "./helpers.ts";

test("a managed policy, which GetOriginRequestPolicy returns like a custom one, is refused UpdateOriginRequestPolicy with IllegalUpdate and DeleteOriginRequestPolicy with IllegalDelete", async () => {
  const { OriginRequestPolicyList } =
    await cloudfront.listOriginRequestPolicies({
      Type: "managed",
    });
  const listed = OriginRequestPolicyList!.Items!.find(
    (item) => item.OriginRequestPolicy!.Id === ALL_VIEWER,
  )!;
  expect(listed.Type).toBe("managed");

  const read = await cloudfront.getOriginRequestPolicy({ Id: ALL_VIEWER });
  const policy = read.OriginRequestPolicy!;
  expect(Object.keys(policy).sort()).toEqual([
    "Id",
    "LastModifiedTime",
    "OriginRequestPolicyConfig",
  ]);
  expect(policy.OriginRequestPolicyConfig!.Name).toBe("Managed-AllViewer");
  expect(policy.LastModifiedTime).toEqual(new Date(0));

  expectError(
    await failure(
      cloudfront.updateOriginRequestPolicy({
        Id: ALL_VIEWER,
        IfMatch: read.ETag,
        OriginRequestPolicyConfig: policy.OriginRequestPolicyConfig!,
      }),
    ),
    AwsPreconditionError,
    {
      code: "IllegalUpdate",
      kind: "refused",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
    },
  );
  expectError(
    await failure(
      cloudfront.deleteOriginRequestPolicy({
        Id: ALL_VIEWER,
        IfMatch: read.ETag,
      }),
    ),
    AwsPreconditionError,
    {
      code: "IllegalDelete",
      kind: "refused",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
    },
  );
});
