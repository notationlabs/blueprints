import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll } from "vitest";
import type { CreateContinuousDeploymentPolicyInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import { name, sdk } from "../helpers.ts";
import {
  cloudfront,
  destroyDistribution,
  failure,
  minimalConfig,
  retryThrottled,
  waitDeployed,
} from "../distribution/helpers.ts";

export type PolicyConfig =
  CreateContinuousDeploymentPolicyInput["ContinuousDeploymentPolicyConfig"];
export type TrafficConfig = NonNullable<PolicyConfig["TrafficConfig"]>;

export const patiently = retryThrottled;

/** The error of a call that must fail, made again while AWS throttles it. */
export function refusal(call: () => Promise<unknown>) {
  return failure(patiently(call));
}

/** A policy's configuration that sends `weight` of the traffic to `dnsName`. */
export function weightConfig(
  dnsName: string,
  traffic: TrafficConfig = {
    Type: "SingleWeight",
    SingleWeightConfig: { Weight: 0.1 },
  },
): PolicyConfig {
  return {
    StagingDistributionDnsNames: { Quantity: 1, Items: [dnsName] },
    Enabled: false,
    TrafficConfig: traffic,
  };
}

/**
 * Sets the distribution's configuration to what `change` makes of it, with
 * the distribution's current ETag, and returns UpdateDistribution's answer.
 */
export async function changeDistribution(
  Id: string,
  change: (
    config: Awaited<
      ReturnType<typeof cloudfront.getDistributionConfig>
    >["DistributionConfig"],
  ) => object,
) {
  return patiently(async () => {
    const { DistributionConfig, ETag } = await cloudfront.getDistributionConfig(
      { Id },
    );
    return cloudfront.updateDistribution({
      Id,
      IfMatch: ETag,
      DistributionConfig: change(DistributionConfig) as never,
    });
  });
}

/**
 * Deletes a policy: detaches it from `primaries` that have it, and deletes it
 * while the distributions' changes deploy. Ignores one that doesn't exist.
 */
export async function destroyPolicy(Id: string, primaries: string[] = []) {
  for (const primary of primaries) {
    try {
      const { DistributionConfig } = await patiently(() =>
        sdk.getDistributionConfig({ Id: primary }),
      );
      if (DistributionConfig!.ContinuousDeploymentPolicyId === Id) {
        await changeDistribution(primary, (config) => ({
          ...config,
          ContinuousDeploymentPolicyId: "",
        }));
      }
    } catch (error) {
      if ((error as { name?: string }).name !== "NoSuchDistribution") {
        throw error;
      }
    }
  }
  for (let attempt = 0; ; attempt++) {
    try {
      const { ETag } = await sdk.getContinuousDeploymentPolicy({ Id });
      await sdk.deleteContinuousDeploymentPolicy({ Id, IfMatch: ETag });
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "NoSuchContinuousDeploymentPolicy") return;
      if (
        attempt < 60 &&
        (code === "PreconditionFailed" ||
          code === "ContinuousDeploymentPolicyInUse" ||
          code === "Throttling")
      ) {
        await sleep(15_000);
        continue;
      }
      throw error;
    }
  }
}

export interface StagingPair {
  /** The primary distribution, disabled. */
  primary: { Id: string; DomainName: string };
  /** A copy of the primary made with CopyDistribution and Staging true. */
  staging: { Id: string; DomainName: string };
  /** Deletes the policy in afterAll, before the distributions. */
  trackPolicy(Id: string): void;
  /** Deletes the distribution in afterAll, after the policies. */
  trackDistribution(Id: string): void;
}

/**
 * Registers a beforeAll that creates a disabled primary distribution and a
 * staging copy of it, enabled unless `enabled` is false, and an afterAll that
 * deletes the policies that the tests track, detached from the primary first,
 * and then the distributions.
 */
export function stagingPair({ enabled = true } = {}): StagingPair {
  const policies: string[] = [];
  const distributions: string[] = [];
  const pair = {
    primary: { Id: "", DomainName: "" },
    staging: { Id: "", DomainName: "" },
    trackPolicy: (Id: string) => void policies.push(Id),
    trackDistribution: (Id: string) => void distributions.push(Id),
  } satisfies StagingPair;
  beforeAll(async () => {
    const primary = await patiently(() =>
      cloudfront.createDistribution({ DistributionConfig: minimalConfig() }),
    );
    pair.primary.Id = primary.Distribution.Id;
    pair.primary.DomainName = primary.Distribution.DomainName;
    distributions.push(pair.primary.Id);
    const staging = await patiently(() =>
      cloudfront.copyDistribution({
        PrimaryDistributionId: pair.primary.Id,
        IfMatch: primary.ETag,
        CallerReference: name("ref"),
        Staging: true,
        Enabled: enabled,
      }),
    );
    pair.staging.Id = staging.Distribution.Id;
    pair.staging.DomainName = staging.Distribution.DomainName;
    distributions.push(pair.staging.Id);
  }, 600_000);
  afterAll(async () => {
    const primaries = distributions.filter((Id) => Id !== pair.staging.Id);
    for (const Id of policies) await destroyPolicy(Id, primaries);
    await Promise.all(distributions.map((Id) => destroyDistribution(Id)));
  }, 3_600_000);
  return pair;
}

/** Enables the distribution and waits until it is deployed. */
export async function enableDistribution(Id: string) {
  await changeDistribution(Id, (config) => ({ ...config, Enabled: true }));
  return waitDeployed(Id);
}

export { cloudfront, failure, waitDeployed };
