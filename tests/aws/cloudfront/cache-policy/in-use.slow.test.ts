import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  destroyDistribution,
  distributions,
  minimalConfig,
} from "../distribution/helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

const create = policies();
const createDistribution = distributions();

test(
  "DeleteCachePolicy of a policy that a distribution uses is refused with CachePolicyInUse 409, and succeeds once the distribution is deleted",
  { timeout: 1_800_000 },
  async () => {
    const { CachePolicy, ETag } = await create();
    const Id = CachePolicy!.Id;
    const distribution = await createDistribution({
      DefaultCacheBehavior: {
        ...minimalConfig().DefaultCacheBehavior,
        CachePolicyId: Id,
      },
    });

    const inUse = await failure(
      cloudfront.deleteCachePolicy({ Id, IfMatch: ETag }),
    );
    // A policy in use can still be changed.
    const updated = await cloudfront.updateCachePolicy({
      Id,
      IfMatch: ETag,
      CachePolicyConfig: {
        ...CachePolicy!.CachePolicyConfig!,
        Comment: "in use",
      },
    });

    await destroyDistribution(distribution.Distribution!.Id);
    await cloudfront.deleteCachePolicy({ Id, IfMatch: updated.ETag });
    const { CachePolicyList } = await cloudfront.listCachePolicies({
      Type: "custom",
    });
    expect(
      (CachePolicyList!.Items ?? []).map((item) => item.CachePolicy!.Id),
    ).not.toContain(Id);

    // Checked last, so that a message that differs still deletes the
    // distribution first.
    expectError(inUse, AwsPreconditionError, {
      code: "CachePolicyInUse",
      status: 409,
      message:
        "The specified cache policy is currently associated with a cache behavior. Please disassociate the policy before deleting.",
    });
  },
);
