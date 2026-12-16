// Generated from distribution-tenant.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "Domains[].ServeOn": ["any", "anycast-ip-list-only"],
  "Domains[].Status": ["active", "inactive"],
  "Customizations.WebAcl.Action": ["override", "disable"],
  "Customizations.GeoRestrictions.RestrictionType": [
    "blacklist",
    "whitelist",
    "none",
  ],
  "ManagedCertificateRequest.ValidationTokenHost": [
    "cloudfront",
    "self-hosted",
  ],
  "ManagedCertificateRequest.CertificateTransparencyLoggingPreference": [
    "enabled",
    "disabled",
  ],
  OnDomainTakeover: ["allow", "reject"],
  Status: ["InProgress", "Deployed"],
} as const;

/** The values of `Domains[].ServeOn`. */
export type DistributionTenantDomainsServeOn =
  (typeof values)["Domains[].ServeOn"][number];

/** The values of `Domains[].Status`. */
export type DistributionTenantDomainsStatus =
  (typeof values)["Domains[].Status"][number];

/** The values of `Customizations.WebAcl.Action`. */
export type DistributionTenantCustomizationsWebAclAction =
  (typeof values)["Customizations.WebAcl.Action"][number];

/** The values of `Customizations.GeoRestrictions.RestrictionType`. */
export type DistributionTenantCustomizationsGeoRestrictionsRestrictionType =
  (typeof values)["Customizations.GeoRestrictions.RestrictionType"][number];

/** The values of `ManagedCertificateRequest.ValidationTokenHost`. */
export type DistributionTenantManagedCertificateRequestValidationTokenHost =
  (typeof values)["ManagedCertificateRequest.ValidationTokenHost"][number];

/** The values of `ManagedCertificateRequest.CertificateTransparencyLoggingPreference`. */
export type DistributionTenantManagedCertificateRequestCertificateTransparencyLoggingPreference =
  (typeof values)["ManagedCertificateRequest.CertificateTransparencyLoggingPreference"][number];

/** The values of `OnDomainTakeover`. */
export type DistributionTenantOnDomainTakeover =
  (typeof values.OnDomainTakeover)[number];

/** The values of `Status`. */
export type DistributionTenantStatus = (typeof values.Status)[number];

/** The CloudFront distribution tenant, with the fields of all of its calls. */
export type DistributionTenant = {
  Id: string;
  Name?: string;
  Arn?: string;
  DistributionId?: string;
  Domains?: Array<{
    Domain?: string;
    ServeOn?: DistributionTenantDomainsServeOn;
    Status?: DistributionTenantDomainsStatus;
  }>;
  Parameters?: Array<{ Name?: string; Value?: string }>;
  Customizations?: {
    WebAcl?: {
      Action?: DistributionTenantCustomizationsWebAclAction;
      Arn?: string;
    };
    Certificate?: { Arn?: string };
    GeoRestrictions?: {
      RestrictionType?: DistributionTenantCustomizationsGeoRestrictionsRestrictionType;
      Locations?: Array<string>;
    };
  };
  ConnectionGroupId?: string;
  ManagedCertificateRequest?: {
    ValidationTokenHost?: DistributionTenantManagedCertificateRequestValidationTokenHost;
    PrimaryDomainName?: string;
    CertificateTransparencyLoggingPreference?: DistributionTenantManagedCertificateRequestCertificateTransparencyLoggingPreference;
  };
  Enabled?: boolean;
  OnDomainTakeover?: DistributionTenantOnDomainTakeover;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: DistributionTenantStatus;
  CreatedTime?: Date;
  LastModifiedTime?: Date;
  ETag?: string;
};
