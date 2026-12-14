import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import {
  CACHING_OPTIMIZED,
  config,
  failure,
  FIRST_ETAG,
  MISSING_ID,
} from "./helpers.ts";

// The default user of .env, which has no CloudFront permissions.
const denied = new CloudFront({ region });

test("a user without CloudFront permissions is refused each call with AccessDenied 403", async () => {
  const calls = {
    CreateCachePolicy: () =>
      denied.createCachePolicy({
        CachePolicyConfig: config(),
      }),
    GetCachePolicy: () => denied.getCachePolicy({ Id: CACHING_OPTIMIZED }),
    GetCachePolicyConfig: () =>
      denied.getCachePolicyConfig({
        Id: CACHING_OPTIMIZED,
      }),
    UpdateCachePolicy: () =>
      denied.updateCachePolicy({
        Id: MISSING_ID,
        IfMatch: FIRST_ETAG,
        CachePolicyConfig: config(),
      }),
    DeleteCachePolicy: () =>
      denied.deleteCachePolicy({
        Id: MISSING_ID,
        IfMatch: FIRST_ETAG,
      }),
    ListCachePolicies: () => denied.listCachePolicies({}),
  };
  for (const [call, send] of Object.entries(calls)) {
    const error = await failure(send());
    expectError(error, AwsPermissionError, {
      code: "AccessDenied",
      status: 403,
      message:
        "User: {arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
    });
    expect(error.message).toContain(`cloudfront:${call}`);
  }
});
