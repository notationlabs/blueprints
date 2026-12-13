import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions } from "../distribution/helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

// The hooks run in the reverse order: the distribution is deleted before the
// policy.
const create = policies();
const createDistribution = distributions();

test("DeleteOriginRequestPolicy of a policy that a distribution uses is refused with OriginRequestPolicyInUse 409, and UpdateOriginRequestPolicy of it succeeds", async () => {
  const created = await create({ Comment: "in use" });
  const { Id } = created.OriginRequestPolicy!;
  const distribution = await createDistribution();
  const config = distribution.Distribution!.DistributionConfig!;
  const { ETag } = await cloudfront.getDistributionConfig({
    Id: distribution.Distribution!.Id,
  });
  await cloudfront.updateDistribution({
    Id: distribution.Distribution!.Id,
    IfMatch: ETag,
    DistributionConfig: {
      ...config,
      DefaultCacheBehavior: {
        ...config.DefaultCacheBehavior!,
        OriginRequestPolicyId: Id,
      },
    },
  });

  const read = await cloudfront.getOriginRequestPolicy({ Id });
  expectError(
    await failure(
      cloudfront.deleteOriginRequestPolicy({ Id, IfMatch: read.ETag }),
    ),
    AwsPreconditionError,
    {
      code: "OriginRequestPolicyInUse",
      kind: "refused",
      status: 409,
    },
  );
  expect((await cloudfront.getOriginRequestPolicy({ Id })).ETag).toBe(
    read.ETag,
  );

  const updated = await cloudfront.updateOriginRequestPolicy({
    Id,
    IfMatch: read.ETag,
    OriginRequestPolicyConfig: {
      ...read.OriginRequestPolicy!.OriginRequestPolicyConfig!,
      Comment: "updated in use",
    },
  });
  expect(updated.OriginRequestPolicy!.OriginRequestPolicyConfig!.Comment).toBe(
    "updated in use",
  );
});
