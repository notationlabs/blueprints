import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { sdk } from "../helpers.ts";
import { distributions } from "../distribution/helpers.ts";
import { cloudfront, failure, keyGroups, publicKeys } from "./helpers.ts";

// Registered first, so that their afterAll runs last: the distribution must be
// gone, or must leave the group out, before the group and its key go.
const key = publicKeys();
const group = keyGroups();
const distribution = distributions();

test("DeleteKeyGroup of a group that a distribution's cache behavior trusts is refused with ResourceInUse 409, UpdateKeyGroup still changes it, and DeleteKeyGroup succeeds once the distribution leaves it out", async () => {
  const pk = (await key()).PublicKey!.Id;
  const created = await group({ Items: [pk] });
  const { Id, KeyGroupConfig } = created.KeyGroup!;
  const dist = await distribution({
    DefaultCacheBehavior: {
      TargetOriginId: "origin",
      ViewerProtocolPolicy: "redirect-to-https",
      CachePolicyId: "4135ea2d-6df8-44a3-9df3-4b5a84be39ad",
      TrustedKeyGroups: { Enabled: true, Quantity: 1, Items: [Id] },
    },
  });
  const distributionId = dist.Distribution!.Id;

  const error = await failure(
    cloudfront.deleteKeyGroup({ Id, IfMatch: created.ETag }),
  );
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "ResourceInUse",
    status: 409,
    message:
      "The specified key group is currently associated with a cache behavior. Please disassociate the key group before deleting.",
  });

  const updated = await cloudfront.updateKeyGroup({
    Id,
    IfMatch: created.ETag,
    KeyGroupConfig: { ...KeyGroupConfig, Comment: "in use" },
  });
  expect(updated.KeyGroup!.KeyGroupConfig.Comment).toBe("in use");

  const { DistributionConfig, ETag } = await sdk.getDistributionConfig({
    Id: distributionId,
  });
  await sdk.updateDistribution({
    Id: distributionId,
    IfMatch: ETag,
    DistributionConfig: {
      ...DistributionConfig!,
      DefaultCacheBehavior: {
        ...DistributionConfig!.DefaultCacheBehavior!,
        TrustedKeyGroups: { Enabled: false, Quantity: 0 },
      },
    },
  });
  await cloudfront.deleteKeyGroup({ Id, IfMatch: updated.ETag });
  await key.destroy(pk);
});
