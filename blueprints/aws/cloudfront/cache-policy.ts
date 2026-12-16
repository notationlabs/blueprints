// Generated from cache-policy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  Type: ["managed", "custom"],
  "ParametersInCacheKeyAndForwardedToOrigin.HeadersConfig.HeaderBehavior": [
    "none",
    "whitelist",
  ],
  "ParametersInCacheKeyAndForwardedToOrigin.CookiesConfig.CookieBehavior": [
    "none",
    "whitelist",
    "allExcept",
    "all",
  ],
  "ParametersInCacheKeyAndForwardedToOrigin.QueryStringsConfig.QueryStringBehavior":
    ["none", "whitelist", "allExcept", "all"],
} as const;

/** The values of `Type`. */
export type CachePolicyType = (typeof values.Type)[number];

/** The values of `ParametersInCacheKeyAndForwardedToOrigin.HeadersConfig.HeaderBehavior`. */
export type CachePolicyParametersInCacheKeyAndForwardedToOriginHeadersConfigHeaderBehavior =
  (typeof values)["ParametersInCacheKeyAndForwardedToOrigin.HeadersConfig.HeaderBehavior"][number];

/** The values of `ParametersInCacheKeyAndForwardedToOrigin.CookiesConfig.CookieBehavior`. */
export type CachePolicyParametersInCacheKeyAndForwardedToOriginCookiesConfigCookieBehavior =
  (typeof values)["ParametersInCacheKeyAndForwardedToOrigin.CookiesConfig.CookieBehavior"][number];

/** The values of `ParametersInCacheKeyAndForwardedToOrigin.QueryStringsConfig.QueryStringBehavior`. */
export type CachePolicyParametersInCacheKeyAndForwardedToOriginQueryStringsConfigQueryStringBehavior =
  (typeof values)["ParametersInCacheKeyAndForwardedToOrigin.QueryStringsConfig.QueryStringBehavior"][number];

/** The CloudFront cache policy, with the fields of all of its calls. */
export type CachePolicy = {
  Id: string;
  ETag?: string;
  LastModifiedTime?: Date;
  Type?: CachePolicyType;
  Name?: string;
  Comment?: string;
  MinTTL?: number;
  DefaultTTL?: number;
  MaxTTL?: number;
  ParametersInCacheKeyAndForwardedToOrigin?: {
    EnableAcceptEncodingGzip?: boolean;
    EnableAcceptEncodingBrotli?: boolean;
    HeadersConfig?: {
      HeaderBehavior?: CachePolicyParametersInCacheKeyAndForwardedToOriginHeadersConfigHeaderBehavior;
      Headers?: { Quantity?: number; Items?: Array<string> };
    };
    CookiesConfig?: {
      CookieBehavior?: CachePolicyParametersInCacheKeyAndForwardedToOriginCookiesConfigCookieBehavior;
      Cookies?: { Quantity?: number; Items?: Array<string> };
    };
    QueryStringsConfig?: {
      QueryStringBehavior?: CachePolicyParametersInCacheKeyAndForwardedToOriginQueryStringsConfigQueryStringBehavior;
      QueryStrings?: { Quantity?: number; Items?: Array<string> };
    };
  };
};
