import { beforeAll, expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { s3Distribution } from "../origin-access-control/distribution.ts";
import {
  cloudfront,
  config,
  destroy,
  failure,
  reads,
  retrying,
} from "./helpers.ts";

let Id: string;
let distributionId: string;
const distribution = s3Distribution(async () => {
  if (Id) await destroy(Id);
});

beforeAll(async () => {
  Id = (
    await retrying(() =>
      cloudfront.createCloudFrontOriginAccessIdentity({
        CloudFrontOriginAccessIdentityConfig: config(),
      }),
    )
  ).CloudFrontOriginAccessIdentity!.Id;
  distributionId = await distribution({
    S3OriginConfig: {
      OriginAccessIdentity: `origin-access-identity/cloudfront/${Id}`,
    },
  });
}, 120_000);

test("DeleteCloudFrontOriginAccessIdentity of an identity that an S3 origin of a distribution uses is refused with CloudFrontOriginAccessIdentityInUse, and the identity stays", async () => {
  const before = await reads(Id);
  expectError(
    await failure(() =>
      cloudfront.deleteCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: before.ETag,
      }),
    ),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "CloudFrontOriginAccessIdentityInUse",
      status: 409,
      message: "The CloudFront origin access identity is still being used.",
    },
  );
  expect(await reads(Id)).toEqual(before);
});

test("a distribution's S3 origin takes the identity as origin-access-identity/cloudfront/{Id}, and GetDistributionConfig returns it in that form", async () => {
  const { DistributionConfig } = await retrying(() =>
    cloudfront.getDistributionConfig({ Id: distributionId }),
  );
  expect(
    DistributionConfig!.Origins!.Items![0].S3OriginConfig!.OriginAccessIdentity,
  ).toBe(`origin-access-identity/cloudfront/${Id}`);
});
