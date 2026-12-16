import { expect, test } from "vitest";
import { certificateFixture } from "../certificate.ts";
import {
  changeDistribution,
  patiently,
  stagingPair,
  weightConfig,
} from "../continuous-deployment-policy/helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, waitDeployed } from "./helpers.ts";

const certificate = certificateFixture();
const pair = stagingPair();

test(
  "UpdateDistributionWithStagingConfig preserves the primary distribution's aliases",
  { timeout: 3_600_000 },
  async () => {
    const alias = `${name("promotion")}.${process.env.CLOUDFLARE_TEST_ZONE_NAME!}`;
    const ViewerCertificate = {
      ACMCertificateArn: await certificate.issue(alias),
      SSLSupportMethod: "sni-only",
      MinimumProtocolVersion: "TLSv1.2_2021",
    };
    const { ContinuousDeploymentPolicy: policy } = await patiently(() =>
      cloudfront.createContinuousDeploymentPolicy({
        ContinuousDeploymentPolicyConfig: {
          ...weightConfig(pair.staging.DomainName),
          Enabled: true,
        },
      }),
    );
    pair.trackPolicy(policy.Id);

    const staging = await changeDistribution(pair.staging.Id, (config) => ({
      ...config,
      ViewerCertificate,
      DefaultRootObject: "index.html",
    }));
    expect(staging.Distribution.DistributionConfig.Aliases?.Quantity).toBe(0);

    const Aliases = { Quantity: 1, Items: [alias] };
    const primary = await changeDistribution(pair.primary.Id, (config) => ({
      ...config,
      ViewerCertificate,
      Aliases,
      ContinuousDeploymentPolicyId: policy.Id,
    }));
    await Promise.all([
      waitDeployed(pair.primary.Id),
      waitDeployed(pair.staging.Id),
    ]);

    const promoted = await patiently(() =>
      cloudfront.updateDistributionWithStagingConfig({
        Id: pair.primary.Id,
        StagingDistributionId: pair.staging.Id,
        IfMatch: `${primary.ETag},${staging.ETag}`,
      }),
    );
    expect(promoted.Distribution.DistributionConfig.Aliases).toStrictEqual(
      Aliases,
    );
    const { DistributionConfig } = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.primary.Id }),
    );
    expect(DistributionConfig.Aliases).toStrictEqual(Aliases);
    expect(DistributionConfig.DefaultRootObject).toBe("index.html");
  },
);
