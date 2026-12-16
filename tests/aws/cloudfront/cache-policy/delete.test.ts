import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  failure,
  FIRST_ETAG,
  MISSING_ID,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

const notFound = {
  code: "NoSuchCachePolicy",
  status: 404,
  message: "The specified cache policy does not exist.",
};

test("DeleteCachePolicy deletes the policy at once: GetCachePolicy then gives NoSuchCachePolicy, ListCachePolicies leaves it out, and a second DeleteCachePolicy gives NoSuchCachePolicy", async () => {
  const { CachePolicy, ETag } = await create();
  const Id = CachePolicy!.Id;
  const answer = await cloudfront.deleteCachePolicy({ Id, IfMatch: ETag });
  expect(withoutMetadata(answer)).toEqual({});
  expectError(
    await failure(cloudfront.getCachePolicy({ Id })),
    AwsNotFoundError,
    notFound,
  );
  const { CachePolicyList } = await cloudfront.listCachePolicies({
    Type: "custom",
  });
  expect(
    (CachePolicyList!.Items ?? []).map((item) => item.CachePolicy!.Id),
  ).not.toContain(Id);
  expectError(
    await failure(cloudfront.deleteCachePolicy({ Id, IfMatch: ETag })),
    AwsNotFoundError,
    notFound,
  );
});

test("GetCachePolicy, GetCachePolicyConfig, UpdateCachePolicy and DeleteCachePolicy of an Id that doesn't exist give NoSuchCachePolicy 404", async () => {
  const Id = MISSING_ID;
  const errors = [
    await failure(cloudfront.getCachePolicy({ Id })),
    await failure(cloudfront.getCachePolicyConfig({ Id })),
    await failure(
      cloudfront.updateCachePolicy({
        Id,
        IfMatch: FIRST_ETAG,
        CachePolicyConfig: config(),
      }),
    ),
    await failure(cloudfront.deleteCachePolicy({ Id, IfMatch: FIRST_ETAG })),
    await failure(cloudfront.getCachePolicy({ Id: "not-a-uuid" })),
  ];
  for (const error of errors) expectError(error, AwsNotFoundError, notFound);
});
