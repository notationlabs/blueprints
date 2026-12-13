import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateDistributionInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });

/** The distribution's configuration, as CreateDistribution takes it. */
export type DistributionConfig = CreateDistributionInput["DistributionConfig"];

/** The ID of the managed cache policy CachingDisabled. */
export const CACHING_DISABLED = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad";
/** The ID of the managed cache policy CachingOptimized. */
export const CACHING_OPTIMIZED = "658327ea-f89d-4fab-a63d-7e88639e58f6";

/** Every comment of a test's distribution starts with this. */
export const COMMENT_PREFIX = "bp-test";

/**
 * A distribution's configuration with one custom origin, `example.com`, and a
 * default cache behaviour that doesn't cache, disabled unless `overrides` say
 * otherwise.
 */
export function minimalConfig(
  overrides: Partial<DistributionConfig> = {},
): DistributionConfig {
  return {
    CallerReference: name("ref"),
    Comment: `${COMMENT_PREFIX} ${name("dist")}`,
    Enabled: false,
    Origins: {
      Quantity: 1,
      Items: [
        {
          Id: "origin",
          DomainName: "example.com",
          CustomOriginConfig: {
            HTTPPort: 80,
            HTTPSPort: 443,
            OriginProtocolPolicy: "https-only",
          },
        },
      ],
    },
    DefaultCacheBehavior: {
      TargetOriginId: "origin",
      ViewerProtocolPolicy: "redirect-to-https",
      CachePolicyId: CACHING_DISABLED,
    },
    ...overrides,
  };
}

/**
 * Registers an afterAll that deletes every distribution that the returned
 * function creates, and returns a function that creates one from
 * `minimalConfig(overrides)` and returns CreateDistribution's answer.
 * `create.track(id)` deletes a distribution that a test created itself.
 */
export function distributions() {
  const ids: string[] = [];
  afterAll(async () => {
    await Promise.all(ids.map((id) => destroyDistribution(id)));
  }, 1_800_000);
  const create = async (overrides: Partial<DistributionConfig> = {}) => {
    const answer = await retryThrottled(() =>
      cloudfront.createDistribution({
        DistributionConfig: minimalConfig(overrides),
      }),
    );
    ids.push(answer.Distribution!.Id);
    return answer;
  };
  create.track = (id: string) => ids.push(id);
  return create;
}

/** Waits until the distribution's Status is Deployed, and returns it. */
export async function waitDeployed(Id: string, timeoutMs = 1_500_000) {
  const start = Date.now();
  for (;;) {
    const answer = await retryThrottled(() => sdk.getDistribution({ Id }));
    if (answer.Distribution!.Status === "Deployed") return answer;
    if (Date.now() - start > timeoutMs) {
      throw new Error(`distribution ${Id} isn't deployed after ${timeoutMs}ms`);
    }
    await sleep(15_000);
  }
}

/**
 * Deletes a distribution: disables it if it is enabled, waits until it is
 * deployed, and deletes it. Ignores one that doesn't exist.
 */
export async function destroyDistribution(Id: string): Promise<void> {
  try {
    const { DistributionConfig, ETag } = await retryThrottled(() =>
      sdk.getDistributionConfig({ Id }),
    );
    if (DistributionConfig!.Enabled) {
      await retryThrottled(() =>
        sdk.updateDistribution({
          Id,
          IfMatch: ETag,
          DistributionConfig: { ...DistributionConfig!, Enabled: false },
        }),
      );
    }
    for (let attempt = 0; ; attempt++) {
      const { ETag: current } = await waitDeployed(Id);
      try {
        await sdk.deleteDistribution({ Id, IfMatch: current });
        return;
      } catch (error) {
        const code = (error as { name?: string }).name;
        // A distribution that is still attached to a resource, such as a
        // staging distribution's policy, is retried a few times.
        if (
          attempt < 10 &&
          (code === "DistributionNotDisabled" ||
            code === "PreconditionFailed" ||
            code === "ResourceInUse" ||
            code === "Throttling")
        ) {
          await sleep(15_000);
          continue;
        }
        throw error;
      }
    }
  } catch (error) {
    if ((error as { name?: string }).name === "NoSuchDistribution") return;
    throw error;
  }
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it. Throws any other error, and fails when the call
// succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

/**
 * Makes the call again while CloudFront answers Throttling, for up to about
 * five minutes. The sessions that test CloudFront share the account's rate
 * limits, so a call can be throttled after the SDK's own retries.
 */
export async function retryThrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code =
        (error as { code?: string }).code ?? (error as { name?: string }).name;
      if (attempt < 30 && code === "Throttling") {
        await sleep(5_000 + Math.random() * 10_000);
        continue;
      }
      throw error;
    }
  }
}
