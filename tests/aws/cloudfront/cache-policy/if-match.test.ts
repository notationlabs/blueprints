import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

const create = policies();

test("UpdateCachePolicy and DeleteCachePolicy without If-Match, or with one that is no version of the policy, are refused with InvalidIfMatchVersion 400 and change nothing", async () => {
  const { CachePolicy, ETag } = await create({ Comment: "unchanged" });
  const { Id, CachePolicyConfig } = CachePolicy!;
  for (const IfMatch of [undefined as never, "E123"]) {
    const errors = [
      await failure(
        cloudfront.updateCachePolicy({
          Id,
          IfMatch,
          CachePolicyConfig: {
            ...CachePolicyConfig!,
            Comment: "changed",
          },
        }),
      ),
      await failure(cloudfront.deleteCachePolicy({ Id, IfMatch })),
    ];
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
  }
  const read = await cloudfront.getCachePolicy({ Id });
  expect(read.CachePolicy).toEqual(CachePolicy);
  expect(read.ETag).toBe(ETag);
});

test("UpdateCachePolicy and DeleteCachePolicy with the ETag of an earlier version are refused with PreconditionFailed 412 and change nothing", async () => {
  const { CachePolicy, ETag: first } = await create({ Comment: "v1" });
  const { Id, CachePolicyConfig } = CachePolicy!;
  const second = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: first,
    CachePolicyConfig: { ...CachePolicyConfig!, Comment: "v2" },
  });
  const errors = [
    await failure(
      cloudfront.updateCachePolicy({
        Id,
        IfMatch: first,
        CachePolicyConfig: {
          ...CachePolicyConfig!,
          Comment: "v3",
        },
      }),
    ),
    await failure(cloudfront.deleteCachePolicy({ Id, IfMatch: first })),
  ];
  for (const error of errors) {
    expectError(error, AwsPreconditionError, {
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions for this operation.",
    });
  }
  const read = await cloudfront.getCachePolicy({ Id });
  expect(read.CachePolicy).toEqual(second.CachePolicy);
  expect(read.ETag).toBe(second.ETag);
});
