// Generated from response-headers-policy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  Type: ["managed", "custom"],
  "CorsConfig.AccessControlAllowMethods.Items": [
    "GET",
    "POST",
    "OPTIONS",
    "PUT",
    "DELETE",
    "PATCH",
    "HEAD",
    "ALL",
  ],
  "SecurityHeadersConfig.FrameOptions.FrameOption": ["DENY", "SAMEORIGIN"],
  "SecurityHeadersConfig.ReferrerPolicy.ReferrerPolicy": [
    "no-referrer",
    "no-referrer-when-downgrade",
    "origin",
    "origin-when-cross-origin",
    "same-origin",
    "strict-origin",
    "strict-origin-when-cross-origin",
    "unsafe-url",
  ],
} as const;

/** The values of `Type`. */
export type ResponseHeadersPolicyType = (typeof values.Type)[number];

/** The values of `CorsConfig.AccessControlAllowMethods.Items`. */
export type ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems =
  (typeof values)["CorsConfig.AccessControlAllowMethods.Items"][number];

/** The values of `SecurityHeadersConfig.FrameOptions.FrameOption`. */
export type ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption =
  (typeof values)["SecurityHeadersConfig.FrameOptions.FrameOption"][number];

/** The values of `SecurityHeadersConfig.ReferrerPolicy.ReferrerPolicy`. */
export type ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy =
  (typeof values)["SecurityHeadersConfig.ReferrerPolicy.ReferrerPolicy"][number];

/** The CloudFront response headers policy, with the fields of all of its calls. */
export type ResponseHeadersPolicy = {
  Id: string;
  ETag?: string;
  LastModifiedTime?: Date;
  Type?: ResponseHeadersPolicyType;
  Name?: string;
  Comment?: string;
  CorsConfig?: {
    AccessControlAllowOrigins?: { Quantity?: number; Items?: Array<string> };
    AccessControlAllowHeaders?: { Quantity?: number; Items?: Array<string> };
    AccessControlAllowMethods?: {
      Quantity?: number;
      Items?: Array<ResponseHeadersPolicyCorsConfigAccessControlAllowMethodsItems>;
    };
    AccessControlAllowCredentials?: boolean;
    AccessControlExposeHeaders?: { Quantity?: number; Items?: Array<string> };
    AccessControlMaxAgeSec?: number;
    OriginOverride?: boolean;
  };
  SecurityHeadersConfig?: {
    XSSProtection?: {
      Override?: boolean;
      Protection?: boolean;
      ModeBlock?: boolean;
      ReportUri?: string;
    };
    FrameOptions?: {
      Override?: boolean;
      FrameOption?: ResponseHeadersPolicySecurityHeadersConfigFrameOptionsFrameOption;
    };
    ReferrerPolicy?: {
      Override?: boolean;
      ReferrerPolicy?: ResponseHeadersPolicySecurityHeadersConfigReferrerPolicyReferrerPolicy;
    };
    ContentSecurityPolicy?: {
      Override?: boolean;
      ContentSecurityPolicy?: string;
    };
    ContentTypeOptions?: { Override?: boolean };
    StrictTransportSecurity?: {
      Override?: boolean;
      IncludeSubdomains?: boolean;
      Preload?: boolean;
      AccessControlMaxAgeSec?: number;
    };
  };
  ServerTimingHeadersConfig?: { Enabled?: boolean; SamplingRate?: number };
  CustomHeadersConfig?: {
    Quantity?: number;
    Items?: Array<{ Header?: string; Value?: string; Override?: boolean }>;
  };
  RemoveHeadersConfig?: {
    Quantity?: number;
    Items?: Array<{ Header?: string }>;
  };
};
