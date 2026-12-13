import { test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, region } from "../helpers.ts";
import { failure, FIRST_ETAG, MISSING_ID, NOTHING } from "./helpers.ts";

// The default user of .env, which has no CloudFront permissions.
const denied = new CloudFront({ region });

test("a user without CloudFront permissions is refused each call with AccessDenied 403", async () => {
  const Id = MISSING_ID;
  const OriginRequestPolicyConfig = { Name: name("orp"), ...NOTHING };
  for (const call of [
    () => denied.createOriginRequestPolicy({ OriginRequestPolicyConfig }),
    () => denied.getOriginRequestPolicy({ Id }),
    () => denied.getOriginRequestPolicyConfig({ Id }),
    () =>
      denied.updateOriginRequestPolicy({
        Id,
        IfMatch: FIRST_ETAG,
        OriginRequestPolicyConfig,
      }),
    () => denied.deleteOriginRequestPolicy({ Id, IfMatch: FIRST_ETAG }),
    () => denied.listOriginRequestPolicies({}),
  ]) {
    expectError(await failure(call()), AwsPermissionError, {
      code: "AccessDenied",
      kind: "permission",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    });
  }
});
