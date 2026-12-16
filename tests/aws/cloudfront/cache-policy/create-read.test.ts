import { expect, test } from "vitest";
import { name } from "../helpers.ts";
import {
  cloudfront,
  config,
  FIRST_ETAG,
  NOTHING,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

test("CreateCachePolicy returns the new policy with its Id, LastModifiedTime, config, ETag and Location, and GetCachePolicy and GetCachePolicyConfig return the same config and ETag at once", async () => {
  const sent = config({
    Comment: "a comment",
    ParametersInCacheKeyAndForwardedToOrigin: {
      EnableAcceptEncodingGzip: true,
      EnableAcceptEncodingBrotli: true,
      HeadersConfig: {
        HeaderBehavior: "whitelist",
        Headers: { Quantity: 1, Items: ["x-a"] },
      },
      CookiesConfig: {
        CookieBehavior: "allExcept",
        Cookies: { Quantity: 1, Items: ["c"] },
      },
      QueryStringsConfig: {
        QueryStringBehavior: "whitelist",
        QueryStrings: { Quantity: 1, Items: ["q"] },
      },
    },
  });
  const before = Date.now();
  const created = withoutMetadata(await create(sent, { exact: true }));
  const { Id, LastModifiedTime } = created.CachePolicy!;
  expect(Id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  expect(LastModifiedTime!.getTime()).toBeGreaterThan(before - 60_000);
  expect(created).toEqual({
    CachePolicy: { Id, LastModifiedTime, CachePolicyConfig: sent },
    ETag: created.ETag,
    Location: `https://cloudfront.amazonaws.com/2020-05-31/cache-policy/${Id}`,
  });
  expect(created.ETag).toMatch(/^E[0-9A-Z]+$/);

  expect(withoutMetadata(await cloudfront.getCachePolicy({ Id }))).toEqual({
    CachePolicy: { Id, LastModifiedTime, CachePolicyConfig: sent },
    ETag: created.ETag,
  });
  expect(
    withoutMetadata(await cloudfront.getCachePolicyConfig({ Id })),
  ).toEqual({ CachePolicyConfig: sent, ETag: created.ETag });
});

test("a policy created with only Name and MinTTL gets DefaultTTL 86400, MaxTTL 31536000, every behaviour none and both Accept-Encoding flags false, and the reads leave out Comment and the lists of names", async () => {
  const Name = name("cp");
  const { CachePolicy } = await create({ Name, MinTTL: 0 }, { exact: true });
  const expected = {
    Name,
    MinTTL: 0,
    DefaultTTL: 86400,
    MaxTTL: 31536000,
    ParametersInCacheKeyAndForwardedToOrigin: {
      ...NOTHING,
      EnableAcceptEncodingBrotli: false,
    },
  };
  expect(CachePolicy!.CachePolicyConfig).toEqual(expected);
  const { CachePolicyConfig } = await cloudfront.getCachePolicyConfig({
    Id: CachePolicy!.Id,
  });
  expect(CachePolicyConfig).toEqual(expected);
  expect(CachePolicyConfig).not.toHaveProperty("Comment");
  const params = CachePolicyConfig!.ParametersInCacheKeyAndForwardedToOrigin!;
  expect(params.HeadersConfig).not.toHaveProperty("Headers");
  expect(params.CookiesConfig).not.toHaveProperty("Cookies");
  expect(params.QueryStringsConfig).not.toHaveProperty("QueryStrings");
});

test("DefaultTTL defaults to MaxTTL when that is less than 86400, MaxTTL defaults to DefaultTTL when that is more than 31536000, and a MinTTL above the default DefaultTTL is accepted", async () => {
  const short = await create({ DefaultTTL: undefined, MinTTL: 0, MaxTTL: 50 });
  expect(short.CachePolicy!.CachePolicyConfig).toMatchObject({
    MinTTL: 0,
    DefaultTTL: 50,
    MaxTTL: 50,
  });
  const long = await create({
    MinTTL: 0,
    DefaultTTL: 50_000_000,
    MaxTTL: undefined,
  });
  expect(long.CachePolicy!.CachePolicyConfig).toMatchObject({
    DefaultTTL: 50_000_000,
    MaxTTL: 50_000_000,
  });
  const high = await create({
    MinTTL: 100_000,
    DefaultTTL: undefined,
    MaxTTL: undefined,
  });
  expect(high.CachePolicy!.CachePolicyConfig).toMatchObject({
    MinTTL: 100_000,
    DefaultTTL: 86400,
    MaxTTL: 31536000,
  });
});

test("every new policy gets the same ETag, and UpdateCachePolicy with the current config gives a new ETag and LastModifiedTime", async () => {
  const a = await create();
  const b = await create();
  expect(a.CachePolicy!.Id).not.toBe(b.CachePolicy!.Id);
  expect(a.ETag).toBe(FIRST_ETAG);
  expect(b.ETag).toBe(FIRST_ETAG);

  const { Id, CachePolicyConfig, LastModifiedTime } = a.CachePolicy!;
  const updated = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: a.ETag,
    CachePolicyConfig,
  });
  expect(updated.CachePolicy!.CachePolicyConfig).toEqual(CachePolicyConfig);
  expect(updated.ETag).not.toBe(a.ETag);
  expect(updated.CachePolicy!.LastModifiedTime!.getTime()).toBeGreaterThan(
    LastModifiedTime!.getTime(),
  );
  const again = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: updated.ETag,
    CachePolicyConfig,
  });
  expect(again.ETag).not.toBe(updated.ETag);
  expect(again.ETag).not.toBe(a.ETag);
});
