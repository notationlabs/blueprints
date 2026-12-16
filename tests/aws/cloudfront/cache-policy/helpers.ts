import { afterAll } from "vitest";
import { type CreateCachePolicyInput } from "../../../../blueprints/aws/cloudfront/index.ts";
import {
  destroyAll,
  retryingCloudfront as cloudfront,
  deleteIfPresent,
  name,
  sdk,
} from "../helpers.ts";

export { cloudfront };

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
export function config(overrides: Partial<CachePolicyConfig> = {}) {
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
    await destroyAll(ids, destroy);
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
  await deleteIfPresent(async () => {
    const { ETag } = await sdk.getCachePolicy({ Id });
    await sdk.deleteCachePolicy({ Id, IfMatch: ETag });
  });
}

export { failure, withoutMetadata } from "../helpers.ts";
