// Generated from distribution.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "Origins.Items[].CustomOriginConfig.OriginProtocolPolicy": [
    "http-only",
    "match-viewer",
    "https-only",
  ],
  "Origins.Items[].CustomOriginConfig.OriginSslProtocols.Items": [
    "SSLv3",
    "TLSv1",
    "TLSv1.1",
    "TLSv1.2",
  ],
  "Origins.Items[].CustomOriginConfig.IpAddressType": [
    "ipv4",
    "ipv6",
    "dualstack",
  ],
  "Origins.Items[].CustomOriginConfig.OriginHttpVersion": ["http1.1", "http2"],
  "Origins.Items[].VpcOriginConfig.OriginHttpVersion": ["http1.1", "http2"],
  "OriginGroups.Items[].SelectionCriteria": ["default", "media-quality-based"],
  "DefaultCacheBehavior.ViewerProtocolPolicy": [
    "allow-all",
    "https-only",
    "redirect-to-https",
  ],
  "DefaultCacheBehavior.AllowedMethods.Items": [
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "OPTIONS",
    "DELETE",
  ],
  "DefaultCacheBehavior.AllowedMethods.CachedMethods.Items": [
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "OPTIONS",
    "DELETE",
  ],
  "DefaultCacheBehavior.LambdaFunctionAssociations.Items[].EventType": [
    "viewer-request",
    "viewer-response",
    "origin-request",
    "origin-response",
  ],
  "DefaultCacheBehavior.FunctionAssociations.Items[].EventType": [
    "viewer-request",
    "viewer-response",
    "origin-request",
    "origin-response",
  ],
  "DefaultCacheBehavior.ForwardedValues.Cookies.Forward": [
    "none",
    "whitelist",
    "all",
  ],
  "CacheBehaviors.Items[].ViewerProtocolPolicy": [
    "allow-all",
    "https-only",
    "redirect-to-https",
  ],
  "CacheBehaviors.Items[].AllowedMethods.Items": [
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "OPTIONS",
    "DELETE",
  ],
  "CacheBehaviors.Items[].AllowedMethods.CachedMethods.Items": [
    "GET",
    "HEAD",
    "POST",
    "PUT",
    "PATCH",
    "OPTIONS",
    "DELETE",
  ],
  "CacheBehaviors.Items[].LambdaFunctionAssociations.Items[].EventType": [
    "viewer-request",
    "viewer-response",
    "origin-request",
    "origin-response",
  ],
  "CacheBehaviors.Items[].FunctionAssociations.Items[].EventType": [
    "viewer-request",
    "viewer-response",
    "origin-request",
    "origin-response",
  ],
  "CacheBehaviors.Items[].ForwardedValues.Cookies.Forward": [
    "none",
    "whitelist",
    "all",
  ],
  PriceClass: ["PriceClass_100", "PriceClass_200", "PriceClass_All", "None"],
  "ViewerCertificate.SSLSupportMethod": ["sni-only", "vip", "static-ip"],
  "ViewerCertificate.MinimumProtocolVersion": [
    "SSLv3",
    "TLSv1",
    "TLSv1_2016",
    "TLSv1.1_2016",
    "TLSv1.2_2018",
    "TLSv1.2_2019",
    "TLSv1.2_2021",
    "TLSv1.3_2025",
    "TLSv1.2_2025",
  ],
  "ViewerCertificate.CertificateSource": ["cloudfront", "iam", "acm"],
  "Restrictions.GeoRestriction.RestrictionType": [
    "blacklist",
    "whitelist",
    "none",
  ],
  HttpVersion: ["http1.1", "http2", "http3", "http2and3"],
  ConnectionMode: ["direct", "tenant-only"],
  "ViewerMtlsConfig.Mode": ["required", "optional", "passthrough"],
  "AliasICPRecordals[].ICPRecordalStatus": ["APPROVED", "SUSPENDED", "PENDING"],
} as const;

/** The values of `Origins.Items[].CustomOriginConfig.OriginProtocolPolicy`. */
export type DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy =
  (typeof values)["Origins.Items[].CustomOriginConfig.OriginProtocolPolicy"][number];

/** The values of `Origins.Items[].CustomOriginConfig.OriginSslProtocols.Items`. */
export type DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems =
  (typeof values)["Origins.Items[].CustomOriginConfig.OriginSslProtocols.Items"][number];

/** The values of `Origins.Items[].CustomOriginConfig.IpAddressType`. */
export type DistributionOriginsItemsCustomOriginConfigIpAddressType =
  (typeof values)["Origins.Items[].CustomOriginConfig.IpAddressType"][number];

/** The values of `Origins.Items[].CustomOriginConfig.OriginHttpVersion`. */
export type DistributionOriginsItemsCustomOriginConfigOriginHttpVersion =
  (typeof values)["Origins.Items[].CustomOriginConfig.OriginHttpVersion"][number];

/** The values of `Origins.Items[].VpcOriginConfig.OriginHttpVersion`. */
export type DistributionOriginsItemsVpcOriginConfigOriginHttpVersion =
  (typeof values)["Origins.Items[].VpcOriginConfig.OriginHttpVersion"][number];

/** The values of `OriginGroups.Items[].SelectionCriteria`. */
export type DistributionOriginGroupsItemsSelectionCriteria =
  (typeof values)["OriginGroups.Items[].SelectionCriteria"][number];

/** The values of `DefaultCacheBehavior.ViewerProtocolPolicy`. */
export type DistributionDefaultCacheBehaviorViewerProtocolPolicy =
  (typeof values)["DefaultCacheBehavior.ViewerProtocolPolicy"][number];

/** The values of `DefaultCacheBehavior.AllowedMethods.Items`. */
export type DistributionDefaultCacheBehaviorAllowedMethodsItems =
  (typeof values)["DefaultCacheBehavior.AllowedMethods.Items"][number];

/** The values of `DefaultCacheBehavior.AllowedMethods.CachedMethods.Items`. */
export type DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems =
  (typeof values)["DefaultCacheBehavior.AllowedMethods.CachedMethods.Items"][number];

/** The values of `DefaultCacheBehavior.LambdaFunctionAssociations.Items[].EventType`. */
export type DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType =
  (typeof values)["DefaultCacheBehavior.LambdaFunctionAssociations.Items[].EventType"][number];

/** The values of `DefaultCacheBehavior.FunctionAssociations.Items[].EventType`. */
export type DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType =
  (typeof values)["DefaultCacheBehavior.FunctionAssociations.Items[].EventType"][number];

/** The values of `DefaultCacheBehavior.ForwardedValues.Cookies.Forward`. */
export type DistributionDefaultCacheBehaviorForwardedValuesCookiesForward =
  (typeof values)["DefaultCacheBehavior.ForwardedValues.Cookies.Forward"][number];

/** The values of `CacheBehaviors.Items[].ViewerProtocolPolicy`. */
export type DistributionCacheBehaviorsItemsViewerProtocolPolicy =
  (typeof values)["CacheBehaviors.Items[].ViewerProtocolPolicy"][number];

/** The values of `CacheBehaviors.Items[].AllowedMethods.Items`. */
export type DistributionCacheBehaviorsItemsAllowedMethodsItems =
  (typeof values)["CacheBehaviors.Items[].AllowedMethods.Items"][number];

/** The values of `CacheBehaviors.Items[].AllowedMethods.CachedMethods.Items`. */
export type DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems =
  (typeof values)["CacheBehaviors.Items[].AllowedMethods.CachedMethods.Items"][number];

/** The values of `CacheBehaviors.Items[].LambdaFunctionAssociations.Items[].EventType`. */
export type DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType =
  (typeof values)["CacheBehaviors.Items[].LambdaFunctionAssociations.Items[].EventType"][number];

/** The values of `CacheBehaviors.Items[].FunctionAssociations.Items[].EventType`. */
export type DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType =
  (typeof values)["CacheBehaviors.Items[].FunctionAssociations.Items[].EventType"][number];

/** The values of `CacheBehaviors.Items[].ForwardedValues.Cookies.Forward`. */
export type DistributionCacheBehaviorsItemsForwardedValuesCookiesForward =
  (typeof values)["CacheBehaviors.Items[].ForwardedValues.Cookies.Forward"][number];

/** The values of `PriceClass`. */
export type DistributionPriceClass = (typeof values.PriceClass)[number];

/** The values of `ViewerCertificate.SSLSupportMethod`. */
export type DistributionViewerCertificateSSLSupportMethod =
  (typeof values)["ViewerCertificate.SSLSupportMethod"][number];

/** The values of `ViewerCertificate.MinimumProtocolVersion`. */
export type DistributionViewerCertificateMinimumProtocolVersion =
  (typeof values)["ViewerCertificate.MinimumProtocolVersion"][number];

/** The values of `ViewerCertificate.CertificateSource`. */
export type DistributionViewerCertificateCertificateSource =
  (typeof values)["ViewerCertificate.CertificateSource"][number];

/** The values of `Restrictions.GeoRestriction.RestrictionType`. */
export type DistributionRestrictionsGeoRestrictionRestrictionType =
  (typeof values)["Restrictions.GeoRestriction.RestrictionType"][number];

/** The values of `HttpVersion`. */
export type DistributionHttpVersion = (typeof values.HttpVersion)[number];

/** The values of `ConnectionMode`. */
export type DistributionConnectionMode = (typeof values.ConnectionMode)[number];

/** The values of `ViewerMtlsConfig.Mode`. */
export type DistributionViewerMtlsConfigMode =
  (typeof values)["ViewerMtlsConfig.Mode"][number];

/** The values of `AliasICPRecordals[].ICPRecordalStatus`. */
export type DistributionAliasICPRecordalsICPRecordalStatus =
  (typeof values)["AliasICPRecordals[].ICPRecordalStatus"][number];

/** The CloudFront distribution, with the fields of all of its calls. */
export type Distribution = {
  Id: string;
  ARN?: string;
  CallerReference?: string;
  Aliases?: { Quantity?: number; Items?: Array<string> };
  DefaultRootObject?: string;
  Origins?: {
    Quantity?: number;
    Items?: Array<{
      Id?: string;
      DomainName?: string;
      OriginPath?: string;
      CustomHeaders?: {
        Quantity?: number;
        Items?: Array<{ HeaderName?: string; HeaderValue?: string }>;
      };
      S3OriginConfig?: {
        OriginAccessIdentity?: string;
        OriginReadTimeout?: number;
      };
      CustomOriginConfig?: {
        HTTPPort?: number;
        HTTPSPort?: number;
        OriginProtocolPolicy?: DistributionOriginsItemsCustomOriginConfigOriginProtocolPolicy;
        OriginSslProtocols?: {
          Quantity?: number;
          Items?: Array<DistributionOriginsItemsCustomOriginConfigOriginSslProtocolsItems>;
        };
        OriginReadTimeout?: number;
        OriginKeepaliveTimeout?: number;
        IpAddressType?: DistributionOriginsItemsCustomOriginConfigIpAddressType;
        OriginMtlsConfig?: { ClientCertificateArn?: string };
        OriginHttpVersion?: DistributionOriginsItemsCustomOriginConfigOriginHttpVersion;
      };
      VpcOriginConfig?: {
        VpcOriginId?: string;
        OwnerAccountId?: string;
        OriginReadTimeout?: number;
        OriginKeepaliveTimeout?: number;
        OriginHttpVersion?: DistributionOriginsItemsVpcOriginConfigOriginHttpVersion;
      };
      ConnectionAttempts?: number;
      ConnectionTimeout?: number;
      ResponseCompletionTimeout?: number;
      OriginShield?: { Enabled?: boolean; OriginShieldRegion?: string };
      OriginAccessControlId?: string;
    }>;
  };
  OriginGroups?: {
    Quantity?: number;
    Items?: Array<{
      Id?: string;
      FailoverCriteria?: {
        StatusCodes?: { Quantity?: number; Items?: Array<number> };
      };
      Members?: { Quantity?: number; Items?: Array<{ OriginId?: string }> };
      SelectionCriteria?: DistributionOriginGroupsItemsSelectionCriteria;
    }>;
  };
  DefaultCacheBehavior?: {
    TargetOriginId?: string;
    TrustedSigners?: {
      Enabled?: boolean;
      Quantity?: number;
      Items?: Array<string>;
    };
    TrustedKeyGroups?: {
      Enabled?: boolean;
      Quantity?: number;
      Items?: Array<string>;
    };
    ViewerProtocolPolicy?: DistributionDefaultCacheBehaviorViewerProtocolPolicy;
    AllowedMethods?: {
      Quantity?: number;
      Items?: Array<DistributionDefaultCacheBehaviorAllowedMethodsItems>;
      CachedMethods?: {
        Quantity?: number;
        Items?: Array<DistributionDefaultCacheBehaviorAllowedMethodsCachedMethodsItems>;
      };
    };
    SmoothStreaming?: boolean;
    Compress?: boolean;
    LambdaFunctionAssociations?: {
      Quantity?: number;
      Items?: Array<{
        LambdaFunctionARN?: string;
        EventType?: DistributionDefaultCacheBehaviorLambdaFunctionAssociationsItemsEventType;
        IncludeBody?: boolean;
      }>;
    };
    FunctionAssociations?: {
      Quantity?: number;
      Items?: Array<{
        FunctionARN?: string;
        EventType?: DistributionDefaultCacheBehaviorFunctionAssociationsItemsEventType;
      }>;
    };
    FieldLevelEncryptionId?: string;
    RealtimeLogConfigArn?: string;
    CachePolicyId?: string;
    OriginRequestPolicyId?: string;
    ResponseHeadersPolicyId?: string;
    GrpcConfig?: { Enabled?: boolean };
    ForwardedValues?: {
      QueryString?: boolean;
      Cookies?: {
        Forward?: DistributionDefaultCacheBehaviorForwardedValuesCookiesForward;
        WhitelistedNames?: { Quantity?: number; Items?: Array<string> };
      };
      Headers?: { Quantity?: number; Items?: Array<string> };
      QueryStringCacheKeys?: { Quantity?: number; Items?: Array<string> };
    };
    MinTTL?: number;
    DefaultTTL?: number;
    MaxTTL?: number;
  };
  CacheBehaviors?: {
    Quantity?: number;
    Items?: Array<{
      PathPattern?: string;
      TargetOriginId?: string;
      TrustedSigners?: {
        Enabled?: boolean;
        Quantity?: number;
        Items?: Array<string>;
      };
      TrustedKeyGroups?: {
        Enabled?: boolean;
        Quantity?: number;
        Items?: Array<string>;
      };
      ViewerProtocolPolicy?: DistributionCacheBehaviorsItemsViewerProtocolPolicy;
      AllowedMethods?: {
        Quantity?: number;
        Items?: Array<DistributionCacheBehaviorsItemsAllowedMethodsItems>;
        CachedMethods?: {
          Quantity?: number;
          Items?: Array<DistributionCacheBehaviorsItemsAllowedMethodsCachedMethodsItems>;
        };
      };
      SmoothStreaming?: boolean;
      Compress?: boolean;
      LambdaFunctionAssociations?: {
        Quantity?: number;
        Items?: Array<{
          LambdaFunctionARN?: string;
          EventType?: DistributionCacheBehaviorsItemsLambdaFunctionAssociationsItemsEventType;
          IncludeBody?: boolean;
        }>;
      };
      FunctionAssociations?: {
        Quantity?: number;
        Items?: Array<{
          FunctionARN?: string;
          EventType?: DistributionCacheBehaviorsItemsFunctionAssociationsItemsEventType;
        }>;
      };
      FieldLevelEncryptionId?: string;
      RealtimeLogConfigArn?: string;
      CachePolicyId?: string;
      OriginRequestPolicyId?: string;
      ResponseHeadersPolicyId?: string;
      GrpcConfig?: { Enabled?: boolean };
      ForwardedValues?: {
        QueryString?: boolean;
        Cookies?: {
          Forward?: DistributionCacheBehaviorsItemsForwardedValuesCookiesForward;
          WhitelistedNames?: { Quantity?: number; Items?: Array<string> };
        };
        Headers?: { Quantity?: number; Items?: Array<string> };
        QueryStringCacheKeys?: { Quantity?: number; Items?: Array<string> };
      };
      MinTTL?: number;
      DefaultTTL?: number;
      MaxTTL?: number;
    }>;
  };
  CustomErrorResponses?: {
    Quantity?: number;
    Items?: Array<{
      ErrorCode?: number;
      ResponsePagePath?: string;
      ResponseCode?: string;
      ErrorCachingMinTTL?: number;
    }>;
  };
  Comment?: string;
  Logging?: {
    Enabled?: boolean;
    IncludeCookies?: boolean;
    Bucket?: string;
    Prefix?: string;
  };
  PriceClass?: DistributionPriceClass;
  Enabled?: boolean;
  ViewerCertificate?: {
    CloudFrontDefaultCertificate?: boolean;
    IAMCertificateId?: string;
    ACMCertificateArn?: string;
    SSLSupportMethod?: DistributionViewerCertificateSSLSupportMethod;
    MinimumProtocolVersion?: DistributionViewerCertificateMinimumProtocolVersion;
    Certificate?: string;
    CertificateSource?: DistributionViewerCertificateCertificateSource;
  };
  Restrictions?: {
    GeoRestriction?: {
      RestrictionType?: DistributionRestrictionsGeoRestrictionRestrictionType;
      Quantity?: number;
      Items?: Array<string>;
    };
  };
  WebACLId?: string;
  HttpVersion?: DistributionHttpVersion;
  IsIPV6Enabled?: boolean;
  ContinuousDeploymentPolicyId?: string;
  Staging?: boolean;
  AnycastIpListId?: string;
  TenantConfig?: {
    ParameterDefinitions?: Array<{
      Name?: string;
      Definition?: {
        StringSchema?: {
          Comment?: string;
          DefaultValue?: string;
          Required?: boolean;
        };
      };
    }>;
  };
  ConnectionMode?: DistributionConnectionMode;
  ViewerMtlsConfig?: {
    Mode?: DistributionViewerMtlsConfigMode;
    TrustStoreConfig?: {
      TrustStoreId?: string;
      AdvertiseTrustStoreCaNames?: boolean;
      IgnoreCertificateExpiry?: boolean;
    };
  };
  ConnectionFunctionAssociation?: { Id?: string };
  CacheTagConfig?: { HeaderName?: string };
  Status?: string;
  LastModifiedTime?: Date;
  InProgressInvalidationBatches?: number;
  DomainName?: string;
  ActiveTrustedSigners?: {
    Enabled?: boolean;
    Quantity?: number;
    Items?: Array<{
      AwsAccountNumber?: string;
      KeyPairIds?: { Quantity?: number; Items?: Array<string> };
    }>;
  };
  ActiveTrustedKeyGroups?: {
    Enabled?: boolean;
    Quantity?: number;
    Items?: Array<{
      KeyGroupId?: string;
      KeyPairIds?: { Quantity?: number; Items?: Array<string> };
    }>;
  };
  AliasICPRecordals?: Array<{
    CNAME?: string;
    ICPRecordalStatus?: DistributionAliasICPRecordalsICPRecordalStatus;
  }>;
  ETag?: string;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
};
