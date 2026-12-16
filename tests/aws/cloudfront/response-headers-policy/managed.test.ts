import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  failure,
  SECURITY_HEADERS_POLICY,
  withoutMetadata,
} from "./helpers.ts";

test("GetResponseHeadersPolicy reads a managed policy, whose LastModifiedTime is the Unix epoch", async () => {
  const read = await cloudfront.getResponseHeadersPolicy({
    Id: SECURITY_HEADERS_POLICY,
  });
  expect(read.ResponseHeadersPolicy.Id).toBe(SECURITY_HEADERS_POLICY);
  expect(read.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name).toBe(
    "Managed-SecurityHeadersPolicy",
  );
  expect(read.ResponseHeadersPolicy.LastModifiedTime.getTime()).toBe(0);
  expect(read.ETag).toMatch(/^E[0-9A-Z]+$/);
});

test("UpdateResponseHeadersPolicy of a managed policy is refused with IllegalUpdate, and DeleteResponseHeadersPolicy with IllegalDelete, and the policy is unchanged", async () => {
  const Id = SECURITY_HEADERS_POLICY;
  const before = await cloudfront.getResponseHeadersPolicy({ Id });
  const { ETag } = before;
  expectError(
    await failure(
      cloudfront.updateResponseHeadersPolicy({
        Id,
        IfMatch: ETag,
        ResponseHeadersPolicyConfig: config({
          Name: before.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
        }),
      }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
    },
  );
  expectError(
    await failure(
      cloudfront.deleteResponseHeadersPolicy({ Id, IfMatch: ETag }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
    },
  );
  const after = await cloudfront.getResponseHeadersPolicy({ Id });
  expect(withoutMetadata(after)).toEqual(withoutMetadata(before));
});

test("a managed policy can have an empty CORS list: Managed-SimpleCORS has AccessControlAllowHeaders with Quantity 0 and Items []", async () => {
  const listed = await cloudfront.listResponseHeadersPolicies({
    Type: "managed",
  });
  const simple = listed.ResponseHeadersPolicyList.Items!.find(
    (i) =>
      i.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name ===
      "Managed-SimpleCORS",
  )!;
  expect(
    simple.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.CorsConfig!
      .AccessControlAllowHeaders,
  ).toEqual({ Quantity: 0, Items: [] });
});
