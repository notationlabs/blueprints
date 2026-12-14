import { expect, test } from "vitest";
import { name } from "../helpers.ts";
import { cloudfront, config, NOTHING, policies } from "./helpers.ts";

const create = policies();

test("UpdateCachePolicy replaces the name, TTLs and parameters, returns the new policy, and GetCachePolicy by the same Id returns it at once", async () => {
  const { CachePolicy, ETag } = await create({
    Comment: "before",
    ParametersInCacheKeyAndForwardedToOrigin: {
      ...NOTHING,
      HeadersConfig: {
        HeaderBehavior: "whitelist",
        Headers: { Quantity: 1, Items: ["x-before"] },
      },
      CookiesConfig: {
        CookieBehavior: "whitelist",
        Cookies: { Quantity: 1, Items: ["before"] },
      },
      QueryStringsConfig: {
        QueryStringBehavior: "whitelist",
        QueryStrings: { Quantity: 1, Items: ["before"] },
      },
    },
  });
  const Id = CachePolicy!.Id;
  const sent = config({
    Name: name("cp-renamed"),
    Comment: "after",
    MinTTL: 5,
    DefaultTTL: 50,
    MaxTTL: 500,
    ParametersInCacheKeyAndForwardedToOrigin: {
      EnableAcceptEncodingGzip: true,
      EnableAcceptEncodingBrotli: true,
      HeadersConfig: {
        HeaderBehavior: "whitelist",
        Headers: { Quantity: 1, Items: ["x-a"] },
      },
      CookiesConfig: { CookieBehavior: "all" },
      QueryStringsConfig: {
        QueryStringBehavior: "allExcept",
        QueryStrings: { Quantity: 1, Items: ["q"] },
      },
    },
  });
  const updated = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: ETag,
    CachePolicyConfig: sent,
  });
  expect(updated.CachePolicy).toEqual({
    Id,
    LastModifiedTime: updated.CachePolicy!.LastModifiedTime,
    CachePolicyConfig: sent,
  });
  const read = await cloudfront.getCachePolicy({ Id });
  expect(read.CachePolicy).toEqual(updated.CachePolicy);
  expect(read.ETag).toBe(updated.ETag);
  await cloudfront.updateCachePolicy({
    Id,
    IfMatch: updated.ETag,
    CachePolicyConfig: {
      ...sent,
      ParametersInCacheKeyAndForwardedToOrigin: NOTHING,
    },
  });
  const cleared = await cloudfront.getCachePolicyConfig({ Id });
  const parameters =
    cleared.CachePolicyConfig!.ParametersInCacheKeyAndForwardedToOrigin!;
  expect(parameters.HeadersConfig).toEqual(NOTHING.HeadersConfig);
  expect(parameters.CookiesConfig).toEqual(NOTHING.CookiesConfig);
  expect(parameters.QueryStringsConfig).toEqual(NOTHING.QueryStringsConfig);
});

test("UpdateCachePolicy without Comment or EnableAcceptEncodingBrotli keeps their values", async () => {
  const { CachePolicy, ETag } = await create({
    Comment: "kept",
    ParametersInCacheKeyAndForwardedToOrigin: {
      ...NOTHING,
      EnableAcceptEncodingBrotli: true,
    },
  });
  const { Id, CachePolicyConfig } = CachePolicy!;
  const { Comment, ...rest } = CachePolicyConfig!;
  const updated = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: ETag,
    CachePolicyConfig: {
      ...rest,
      MinTTL: 2,
      ParametersInCacheKeyAndForwardedToOrigin: { ...NOTHING },
    },
  });
  expect(updated.CachePolicy!.CachePolicyConfig).toMatchObject({
    Comment: "kept",
    MinTTL: 2,
    ParametersInCacheKeyAndForwardedToOrigin: {
      EnableAcceptEncodingBrotli: true,
    },
  });
  const { CachePolicyConfig: read } = await cloudfront.getCachePolicyConfig({
    Id,
  });
  expect(read).toEqual(updated.CachePolicy!.CachePolicyConfig);
});

test('UpdateCachePolicy with Comment "" clears the comment, and the reads then return Comment ""', async () => {
  const { CachePolicy, ETag } = await create({ Comment: "to clear" });
  const { Id, CachePolicyConfig } = CachePolicy!;
  const updated = await cloudfront.updateCachePolicy({
    Id,
    IfMatch: ETag,
    CachePolicyConfig: { ...CachePolicyConfig!, Comment: "" },
  });
  expect(updated.CachePolicy!.CachePolicyConfig!.Comment).toBe("");
  const read = await cloudfront.getCachePolicy({ Id });
  expect(read.CachePolicy!.CachePolicyConfig!.Comment).toBe("");
  const { CachePolicyConfig: config } = await cloudfront.getCachePolicyConfig({
    Id,
  });
  expect(config!.Comment).toBe("");
});
