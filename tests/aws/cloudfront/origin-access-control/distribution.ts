import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import type { CreateDistributionInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { name, sdk } from "../helpers.ts";
import { cloudfront, retrying } from "./helpers.ts";

// The ID of the managed cache policy CachingDisabled.
const CACHING_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";

type Origin =
  CreateDistributionInput["DistributionConfig"]["Origins"]["Items"][number];

/** Deletes a distribution once it is deployed. */
async function destroyDistribution(Id: string) {
  for (;;) {
    const { Distribution, ETag } = await retrying(() =>
      sdk.getDistribution({ Id }),
    );
    if (Distribution!.Status === "Deployed") {
      await retrying(() => sdk.deleteDistribution({ Id, IfMatch: ETag }));
      return;
    }
    await sleep(20_000);
  }
}

/**
 * Registers an afterAll that deletes the distribution that the returned
 * function creates and then calls `after`, such as to delete what the
 * distribution used. The returned function creates a disabled distribution
 * with an S3 origin from `origin`, whose bucket doesn't need to exist, and
 * returns its Id.
 */
export function s3Distribution(after: () => Promise<void>) {
  let Id: string | undefined;
  afterAll(async () => {
    if (Id) await destroyDistribution(Id);
    await after();
  }, 1_800_000);
  return async (origin: Omit<Origin, "Id" | "DomainName">) => {
    const { Distribution } = await retrying(() =>
      cloudfront.createDistribution({
        DistributionConfig: {
          CallerReference: name("dist"),
          Comment: `bp-test ${name("in-use")}`,
          Enabled: false,
          Origins: {
            Quantity: 1,
            Items: [
              {
                Id: "s3",
                DomainName: `${name("bucket")}.s3.us-east-1.amazonaws.com`,
                ...origin,
              } as Origin,
            ],
          },
          DefaultCacheBehavior: {
            TargetOriginId: "s3",
            ViewerProtocolPolicy: "redirect-to-https",
            CachePolicyId: CACHING_DISABLED,
          },
        },
      }),
    );
    Id = Distribution.Id;
    return Id;
  };
}
