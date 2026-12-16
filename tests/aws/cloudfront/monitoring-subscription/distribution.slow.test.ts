import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, retryThrottled, sdk } from "../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  waitDeployed,
  withoutMetadata,
} from "../distribution/helpers.ts";

const distribution = distributions();

const enabled = {
  MonitoringSubscription: {
    RealtimeMetricsSubscriptionConfig: {
      RealtimeMetricsSubscriptionStatus: "Enabled" as const,
    },
  },
};

// A lost create response can still leave billed metrics enabled. The test
// owns the distribution, so always try to remove its subscription.
async function disable(DistributionId: string) {
  try {
    await retryThrottled(() =>
      cloudfront.deleteMonitoringSubscription({ DistributionId }),
    );
  } catch (error) {
    if (!(
      error instanceof AwsNotFoundError &&
      (error.code === "NoSuchDistribution" ||
        error.code === "NoSuchMonitoringSubscription")
    ))
      throw error;
  }
}

// The tests run at once, as each waits minutes for a deployment. Each test
// turns the additional metrics on only for the checks that need them, and
// turns them off as soon as it can.

test.concurrent(
  "an Enabled subscription is kept when the distribution is updated, both while the update is InProgress and once it is Deployed",
  { tags: ["cost"], timeout: 1_800_000 },
  async () => {
    const DistributionId = (await distribution()).Distribution!.Id;
    try {
      await cloudfront.createMonitoringSubscription({
        DistributionId,
        ...enabled,
      });
      const { DistributionConfig, ETag } = await sdk.getDistributionConfig({
        Id: DistributionId,
      });
      await sdk.updateDistribution({
        Id: DistributionId,
        IfMatch: ETag,
        DistributionConfig: {
          ...DistributionConfig!,
          Comment: `${DistributionConfig!.Comment} updated`,
        },
      });
      expect(
        withoutMetadata(
          await cloudfront.getMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual(enabled);
      await waitDeployed(DistributionId);
      expect(
        withoutMetadata(
          await cloudfront.getMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual(enabled);
    } finally {
      await disable(DistributionId);
    }
  },
);

test.concurrent(
  "a staging distribution made by CopyDistribution with Staging true can have an Enabled subscription",
  { tags: ["cost"], timeout: 1_800_000 },
  async () => {
    const PrimaryDistributionId = (await distribution()).Distribution!.Id;
    const { ETag } = await waitDeployed(PrimaryDistributionId);
    const copy = await cloudfront.copyDistribution({
      PrimaryDistributionId,
      Staging: true,
      IfMatch: ETag!,
      CallerReference: name("ref"),
    });
    const DistributionId = copy.Distribution!.Id;
    distribution.track(DistributionId);
    expect(copy.Distribution!.DistributionConfig.Staging).toBe(true);

    try {
      const answer = withoutMetadata(
        await cloudfront.createMonitoringSubscription({
          DistributionId,
          ...enabled,
        }),
      );
      expect(answer).toEqual(enabled);
      expect(
        withoutMetadata(
          await cloudfront.getMonitoringSubscription({ DistributionId }),
        ),
      ).toEqual(enabled);
    } finally {
      await disable(DistributionId);
    }
  },
);

test.concurrent(
  "DeleteDistribution of a disabled, deployed distribution with an Enabled subscription succeeds, after which GetMonitoringSubscription is NoSuchDistribution",
  { tags: ["cost"], timeout: 1_800_000 },
  async () => {
    const DistributionId = (await distribution()).Distribution!.Id;
    const { ETag } = await waitDeployed(DistributionId);
    try {
      await cloudfront.createMonitoringSubscription({
        DistributionId,
        ...enabled,
      });
      await sdk.deleteDistribution({ Id: DistributionId, IfMatch: ETag });
    } finally {
      await disable(DistributionId);
    }
    expectError(
      await failure(cloudfront.getMonitoringSubscription({ DistributionId })),
      AwsNotFoundError,
      {
        kind: "not found",
        code: "NoSuchDistribution",
        status: 404,
        message: "The specified distribution does not exist.",
      },
    );
  },
);
