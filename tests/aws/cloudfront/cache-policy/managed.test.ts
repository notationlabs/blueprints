import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { CACHING_OPTIMIZED, cloudfront, failure } from "./helpers.ts";

test("a managed policy, which GetCachePolicy returns like a custom one, is refused UpdateCachePolicy with IllegalUpdate and DeleteCachePolicy with IllegalDelete", async () => {
  const Id = CACHING_OPTIMIZED;
  const { CachePolicy, ETag } = await cloudfront.getCachePolicy({ Id });
  expect(Object.keys(CachePolicy!).sort()).toEqual([
    "CachePolicyConfig",
    "Id",
    "LastModifiedTime",
  ]);
  expect(CachePolicy!.CachePolicyConfig!.Name).toBe("Managed-CachingOptimized");
  expect(CachePolicy!.LastModifiedTime).toEqual(new Date(0));

  expectError(
    await failure(
      cloudfront.updateCachePolicy({
        Id,
        IfMatch: ETag,
        CachePolicyConfig: CachePolicy!.CachePolicyConfig!,
      }),
    ),
    AwsPreconditionError,
    {
      code: "IllegalUpdate",
      status: 400,
      message:
        "The request failed because update is not allowed for this policy.",
    },
  );
  expectError(
    await failure(cloudfront.deleteCachePolicy({ Id, IfMatch: ETag })),
    AwsPreconditionError,
    {
      code: "IllegalDelete",
      status: 400,
      message:
        "The request failed because delete is not allowed for this policy.",
    },
  );
  const after = await cloudfront.getCachePolicy({ Id });
  expect(after.CachePolicy).toEqual(CachePolicy);
  expect(after.ETag).toBe(ETag);
});
