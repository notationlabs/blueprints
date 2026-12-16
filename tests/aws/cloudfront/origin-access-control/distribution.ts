import { afterAll } from "vitest";
import type { CreateDistributionInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { destroyDistribution } from "../distribution/helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, retrying } from "./helpers.ts";

// The ID of the managed cache policy CachingDisabled.
const CACHING_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";

type Origin =
  CreateDistributionInput["DistributionConfig"]["Origins"]["Items"][number];

/**
 * Registers an afterAll that deletes the distribution that the returned
 * function creates and then calls `after`, such as to delete what the
 * distribution used, even when deleting the distribution fails or times out.
 * The returned function creates a disabled distribution with an S3 origin from
 * `origin`, whose bucket doesn't need to exist, and returns its Id.
 */
export function s3Distribution(after: () => Promise<void>) {
  let Id: string | undefined;
  afterAll(async () => {
    try {
      if (Id) await destroyDistribution(Id);
    } finally {
      await after();
    }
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
