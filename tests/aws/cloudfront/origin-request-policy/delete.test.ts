import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  failure,
  FIRST_ETAG,
  MISSING_ID,
  NOTHING,
  policies,
} from "./helpers.ts";
import { name } from "../helpers.ts";

const create = policies();

const notFound = {
  code: "NoSuchOriginRequestPolicy",
  kind: "not found",
  status: 404,
  message: "The specified origin request policy does not exist.",
};

test("DeleteOriginRequestPolicy deletes the policy at once: GetOriginRequestPolicy then gives NoSuchOriginRequestPolicy, ListOriginRequestPolicies leaves it out, and a second DeleteOriginRequestPolicy gives NoSuchOriginRequestPolicy", async () => {
  const created = await create();
  const { Id } = created.OriginRequestPolicy!;
  await cloudfront.deleteOriginRequestPolicy({ Id, IfMatch: created.ETag });

  expectError(
    await failure(cloudfront.getOriginRequestPolicy({ Id })),
    AwsNotFoundError,
    notFound,
  );
  const { OriginRequestPolicyList } =
    await cloudfront.listOriginRequestPolicies({
      Type: "custom",
    });
  expect(
    (OriginRequestPolicyList!.Items ?? []).map(
      (i) => i.OriginRequestPolicy!.Id,
    ),
  ).not.toContain(Id);
  expectError(
    await failure(
      cloudfront.deleteOriginRequestPolicy({ Id, IfMatch: created.ETag }),
    ),
    AwsNotFoundError,
    notFound,
  );
});

test("GetOriginRequestPolicy, GetOriginRequestPolicyConfig, UpdateOriginRequestPolicy and DeleteOriginRequestPolicy of an Id that doesn't exist, or that isn't a UUID, give NoSuchOriginRequestPolicy 404", async () => {
  for (const Id of [MISSING_ID, "nope"]) {
    for (const call of [
      () => cloudfront.getOriginRequestPolicy({ Id }),
      () => cloudfront.getOriginRequestPolicyConfig({ Id }),
      () =>
        cloudfront.updateOriginRequestPolicy({
          Id,
          IfMatch: FIRST_ETAG,
          OriginRequestPolicyConfig: { Name: name("orp"), ...NOTHING },
        }),
      () => cloudfront.deleteOriginRequestPolicy({ Id, IfMatch: FIRST_ETAG }),
    ]) {
      expectError(await failure(call()), AwsNotFoundError, notFound);
    }
  }
  // Without If-Match, DeleteOriginRequestPolicy is refused for the If-Match
  // before CloudFront looks for the policy.
  const error = await failure(
    cloudfront.deleteOriginRequestPolicy({
      Id: MISSING_ID,
    } as never),
  );
  expect(error.code).toBe("InvalidIfMatchVersion");
});
