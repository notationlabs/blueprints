import { expect, test } from "vitest";
import {
  cloudfront,
  NOTHING,
  policies,
  type OriginRequestPolicyConfig,
} from "./helpers.ts";

const create = policies();

test("GetOriginRequestPolicy, GetOriginRequestPolicyConfig and ListOriginRequestPolicies preserve each behaviour and its list of names", async () => {
  const list = { Quantity: 1, Items: ["x-a"] };
  const variants: Omit<OriginRequestPolicyConfig, "Name">[] = [
    NOTHING,
    {
      HeadersConfig: { HeaderBehavior: "whitelist", Headers: list },
      CookiesConfig: { CookieBehavior: "whitelist", Cookies: list },
      QueryStringsConfig: {
        QueryStringBehavior: "whitelist",
        QueryStrings: list,
      },
    },
    {
      HeadersConfig: { HeaderBehavior: "allExcept", Headers: list },
      CookiesConfig: { CookieBehavior: "allExcept", Cookies: list },
      QueryStringsConfig: {
        QueryStringBehavior: "allExcept",
        QueryStrings: list,
      },
    },
    {
      HeadersConfig: { HeaderBehavior: "allViewer" },
      CookiesConfig: { CookieBehavior: "all" },
      QueryStringsConfig: { QueryStringBehavior: "all" },
    },
    {
      ...NOTHING,
      HeadersConfig: {
        HeaderBehavior: "allViewerAndWhitelistCloudFront",
        Headers: { Quantity: 1, Items: ["CloudFront-Viewer-Country"] },
      },
    },
  ];
  for (const variant of variants) {
    const created = await create(variant);
    const Id = created.OriginRequestPolicy.Id;
    const read = await cloudfront.getOriginRequestPolicy({ Id });
    const config = await cloudfront.getOriginRequestPolicyConfig({ Id });
    const page = await cloudfront.listOriginRequestPolicies({ Type: "custom" });
    const listed = page.OriginRequestPolicyList.Items!.find(
      (item) => item.OriginRequestPolicy.Id === Id,
    )!;
    for (const result of [
      created.OriginRequestPolicy.OriginRequestPolicyConfig,
      read.OriginRequestPolicy.OriginRequestPolicyConfig,
      config.OriginRequestPolicyConfig,
      listed.OriginRequestPolicy.OriginRequestPolicyConfig,
    ]) {
      const actual = result;
      expect(actual.HeadersConfig).toEqual(variant.HeadersConfig);
      expect(actual.CookiesConfig).toEqual(variant.CookiesConfig);
      expect(actual.QueryStringsConfig).toEqual(variant.QueryStringsConfig);
    }
  }
});
