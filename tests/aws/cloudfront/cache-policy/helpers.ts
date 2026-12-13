import { setTimeout as sleep } from "node:timers/promises";
import { afterAll } from "vitest";
import {
  AwsUnavailableError,
  CloudFront,
  type CreateCachePolicyInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region, sdk } from "../helpers.ts";

// The lanes that test CloudFront share the account's rate, so a call that
// CloudFront throttles is retried a few times, after the SDK's own retries.
// No other error is retried.
function retrying<T extends object>(client: T): T {
  return new Proxy(client, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return async (...args: unknown[]) => {
        for (let attempt = 1; ; attempt++) {
          try {
            return await value.apply(target, args);
          } catch (error) {
            if (!(error instanceof AwsUnavailableError) || attempt === 5) {
              throw error;
            }
            await sleep(2_000 * attempt);
          }
        }
      };
    },
  });
}

export const cloudfront = retrying(new CloudFront({ region, credentials }));

/** A policy's config, as CreateCachePolicy takes it. */
export type CachePolicyConfig = CreateCachePolicyInput["CachePolicyConfig"];

/** The ETag that CloudFront gives each new policy. */
export const FIRST_ETAG = "E23ZP02F085DFQ";

/** The ID of the managed cache policy CachingOptimized. */
export const CACHING_OPTIMIZED = "658327ea-f89d-4fab-a63d-7e88639e58f6";

/** A UUID that is no policy's Id. */
export const MISSING_ID = "00000000-0000-0000-0000-000000000000";

/** Parameters that put nothing in the cache key. */
export const NOTHING = {
  EnableAcceptEncodingGzip: false,
  HeadersConfig: { HeaderBehavior: "none" },
  CookiesConfig: { CookieBehavior: "none" },
  QueryStringsConfig: { QueryStringBehavior: "none" },
} as const;

/**
 * A config with a new name, every TTL and parameters that put nothing in the
 * cache key, with `overrides` on top.
 */
export function config(
  overrides: Partial<CachePolicyConfig> = {},
): CachePolicyConfig {
  return {
    Name: name("cp"),
    MinTTL: 1,
    DefaultTTL: 100,
    MaxTTL: 1000,
    ParametersInCacheKeyAndForwardedToOrigin: { ...NOTHING },
    ...overrides,
  };
}

/**
 * Registers an afterAll that deletes each policy that the returned function
 * creates, and returns a function that creates one from `config(overrides)`,
 * or from `overrides` as they are when `exact` is set, and returns
 * CreateCachePolicy's answer. `create.track(id)` deletes a policy that a test
 * created itself.
 */
export function policies() {
  const ids: string[] = [];
  afterAll(async () => {
    for (const Id of ids) await destroy(Id);
  });
  const create = async (
    overrides: Partial<CachePolicyConfig> = {},
    { exact = false } = {},
  ) => {
    const answer = await cloudfront.createCachePolicy({
      CachePolicyConfig: exact
        ? (overrides as CachePolicyConfig)
        : config(overrides),
    });
    ids.push(answer.CachePolicy!.Id);
    return answer;
  };
  create.track = (Id: string) => ids.push(Id);
  return create;
}

/**
 * Deletes a policy by its Id, retrying when CloudFront throttles. Ignores one
 * that doesn't exist.
 */
export async function destroy(Id: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      const { ETag } = await sdk.getCachePolicy({ Id });
      await sdk.deleteCachePolicy({ Id, IfMatch: ETag });
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "NoSuchCachePolicy") return;
      if (code !== "Throttling" || attempt === 5) throw error;
      await sleep(2_000 * attempt);
    }
  }
}

export { failure, withoutMetadata } from "../distribution/helpers.ts";
