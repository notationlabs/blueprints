import { afterAll } from "vitest";
import type { AwsError } from "../../../../blueprints/aws/cloudfront/index.ts";
import {
  cloudfront,
  type DistributionConfig,
  destroyDistribution,
  failure,
  minimalConfig,
  retryThrottled,
} from "./helpers.ts";

/**
 * Registers an afterAll that deletes any distribution that CreateDistribution
 * accepted by mistake, and returns a function that sends `config` to
 * CreateDistribution and returns the error that it answered with.
 *
 * CreateDistribution answers Throttling when many requests come at once, so
 * the function waits and sends the request again until AWS answers with
 * something else.
 */
export function refusals() {
  const accepted: string[] = [];
  afterAll(async () => {
    await Promise.all(accepted.map((id) => destroyDistribution(id)));
  }, 1_800_000);
  return async (config: unknown): Promise<AwsError> => {
    return failure(
      retryThrottled(async () => {
        const answer = await cloudfront.createDistribution({
          DistributionConfig: config as never,
        });
        accepted.push(answer.Distribution!.Id);
        return answer;
      }),
    );
  };
}

/** `minimalConfig()` without the top-level member `key`. */
export function without(key: keyof DistributionConfig) {
  const config = minimalConfig() as Record<string, unknown>;
  delete config[key];
  return config;
}

/**
 * `minimalConfig()` with `changes` made to its default cache behaviour, and
 * the members `drop` removed from it.
 */
export function withBehavior(
  changes: Record<string, unknown>,
  drop: string[] = [],
) {
  const config = minimalConfig();
  const behavior = { ...config.DefaultCacheBehavior, ...changes } as Record<
    string,
    unknown
  >;
  for (const key of drop) delete behavior[key];
  return { ...config, DefaultCacheBehavior: behavior };
}

/**
 * `minimalConfig()` with `changes` made to its origin and `custom` made to the
 * origin's CustomOriginConfig.
 */
export function withOrigin(
  changes: Record<string, unknown>,
  custom: Record<string, unknown> = {},
) {
  const config = minimalConfig();
  const origin = config.Origins.Items![0]!;
  return {
    ...config,
    Origins: {
      Quantity: 1,
      Items: [
        {
          ...origin,
          ...changes,
          CustomOriginConfig: { ...origin.CustomOriginConfig, ...custom },
        },
      ],
    },
  };
}
