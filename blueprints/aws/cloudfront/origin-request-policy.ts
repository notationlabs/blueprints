// Generated from origin-request-policy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  Type: ["managed", "custom"],
  "HeadersConfig.HeaderBehavior": [
    "none",
    "whitelist",
    "allViewer",
    "allViewerAndWhitelistCloudFront",
    "allExcept",
  ],
  "CookiesConfig.CookieBehavior": ["none", "whitelist", "all", "allExcept"],
  "QueryStringsConfig.QueryStringBehavior": [
    "none",
    "whitelist",
    "all",
    "allExcept",
  ],
} as const;

/** The values of `Type`. */
export type OriginRequestPolicyType = (typeof values.Type)[number];

/** The values of `HeadersConfig.HeaderBehavior`. */
export type OriginRequestPolicyHeadersConfigHeaderBehavior =
  (typeof values)["HeadersConfig.HeaderBehavior"][number];

/** The values of `CookiesConfig.CookieBehavior`. */
export type OriginRequestPolicyCookiesConfigCookieBehavior =
  (typeof values)["CookiesConfig.CookieBehavior"][number];

/** The values of `QueryStringsConfig.QueryStringBehavior`. */
export type OriginRequestPolicyQueryStringsConfigQueryStringBehavior =
  (typeof values)["QueryStringsConfig.QueryStringBehavior"][number];

/** The CloudFront origin request policy, with the fields of all of its calls. */
export type OriginRequestPolicy = {
  Id: string;
  ETag?: string;
  LastModifiedTime?: Date;
  Type?: OriginRequestPolicyType;
  Name?: string;
  Comment?: string;
  HeadersConfig?: {
    HeaderBehavior?: OriginRequestPolicyHeadersConfigHeaderBehavior;
    Headers?: { Quantity?: number; Items?: Array<string> };
  };
  CookiesConfig?: {
    CookieBehavior?: OriginRequestPolicyCookiesConfigCookieBehavior;
    Cookies?: { Quantity?: number; Items?: Array<string> };
  };
  QueryStringsConfig?: {
    QueryStringBehavior?: OriginRequestPolicyQueryStringsConfigQueryStringBehavior;
    QueryStrings?: { Quantity?: number; Items?: Array<string> };
  };
};
