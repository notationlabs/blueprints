import { expect, test } from "vitest";
import {
  cloudfront,
  NOTHING,
  policies,
  type CachePolicyConfig,
} from "./helpers.ts";

const create = policies();

test("GetCachePolicy, GetCachePolicyConfig and ListCachePolicies preserve each behaviour and its list of names", async () => {
  const list = { Quantity: 1, Items: ["x-a"] };
  const variants: NonNullable<
    CachePolicyConfig["ParametersInCacheKeyAndForwardedToOrigin"]
  >[] = [
    NOTHING,
    {
      EnableAcceptEncodingGzip: false,
      HeadersConfig: { HeaderBehavior: "whitelist", Headers: list },
      CookiesConfig: { CookieBehavior: "whitelist", Cookies: list },
      QueryStringsConfig: {
        QueryStringBehavior: "whitelist",
        QueryStrings: list,
      },
    },
    {
      EnableAcceptEncodingGzip: false,
      HeadersConfig: { HeaderBehavior: "none" },
      CookiesConfig: { CookieBehavior: "allExcept", Cookies: list },
      QueryStringsConfig: {
        QueryStringBehavior: "allExcept",
        QueryStrings: list,
      },
    },
    {
      EnableAcceptEncodingGzip: false,
      HeadersConfig: { HeaderBehavior: "none" },
      CookiesConfig: { CookieBehavior: "all" },
      QueryStringsConfig: { QueryStringBehavior: "all" },
    },
  ];
  for (const variant of variants) {
    const created = await create({
      ParametersInCacheKeyAndForwardedToOrigin: variant,
    });
    const Id = created.CachePolicy.Id;
    const read = await cloudfront.getCachePolicy({ Id });
    const config = await cloudfront.getCachePolicyConfig({ Id });
    const page = await cloudfront.listCachePolicies({ Type: "custom" });
    const listed = page.CachePolicyList.Items!.find(
      (item) => item.CachePolicy.Id === Id,
    )!;
    for (const result of [
      created.CachePolicy.CachePolicyConfig,
      read.CachePolicy.CachePolicyConfig,
      config.CachePolicyConfig,
      listed.CachePolicy.CachePolicyConfig,
    ]) {
      const actual = result.ParametersInCacheKeyAndForwardedToOrigin;
      expect(actual.HeadersConfig).toEqual(variant.HeadersConfig);
      expect(actual.CookiesConfig).toEqual(variant.CookiesConfig);
      expect(actual.QueryStringsConfig).toEqual(variant.QueryStringsConfig);
    }
  }
});
