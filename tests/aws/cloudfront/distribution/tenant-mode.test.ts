import { expect, test } from "vitest";
import { cloudfront, distributions, retryThrottled } from "./helpers.ts";

const create = distributions();

test("A tenant-only distribution keeps its connection mode and parameter definitions after an update", async () => {
  const TenantConfig = {
    ParameterDefinitions: [
      { Name: "origin", Definition: { StringSchema: { Required: true } } },
    ],
  };
  const {
    Distribution: { Id },
    ETag,
  } = await create({ ConnectionMode: "tenant-only", TenantConfig });
  const { DistributionConfig } = await cloudfront.getDistributionConfig({ Id });
  for (const member of [
    "PriceClass",
    "IsIPV6Enabled",
    "Aliases",
    "ContinuousDeploymentPolicyId",
    "Staging",
  ])
    expect(DistributionConfig).not.toHaveProperty(member);
  for (const member of ["TrustedSigners", "SmoothStreaming"])
    expect(DistributionConfig.DefaultCacheBehavior).not.toHaveProperty(member);
  expect(DistributionConfig.ViewerCertificate.SSLSupportMethod).toBe(
    "sni-only",
  );
  expect(DistributionConfig).toMatchObject({
    ConnectionMode: "tenant-only",
    TenantConfig,
  });
  const Comment = DistributionConfig.Comment + " changed";
  const updated = await retryThrottled(() =>
    cloudfront.updateDistribution({
      Id,
      IfMatch: ETag,
      DistributionConfig: { ...DistributionConfig, Comment },
    }),
  );
  const after = await cloudfront.getDistributionConfig({ Id });
  expect(after.ETag).toBe(updated.ETag);
  expect(after.DistributionConfig).toEqual({ ...DistributionConfig, Comment });
});
