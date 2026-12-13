// Generated from continuous-deployment-policy.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "TrafficConfig.Type": ["SingleWeight", "SingleHeader"],
} as const;

/** The values of `TrafficConfig.Type`. */
export type ContinuousDeploymentPolicyTrafficConfigType =
  (typeof values)["TrafficConfig.Type"][number];

/** The CloudFront continuous deployment policy, with the fields of all of its calls. */
export type ContinuousDeploymentPolicy = {
  Id: string;
  LastModifiedTime?: Date;
  StagingDistributionDnsNames?: { Quantity?: number; Items?: Array<string> };
  Enabled?: boolean;
  TrafficConfig?: {
    SingleWeightConfig?: {
      Weight?: number;
      SessionStickinessConfig?: { IdleTTL?: number; MaximumTTL?: number };
    };
    SingleHeaderConfig?: { Header?: string; Value?: string };
    Type?: ContinuousDeploymentPolicyTrafficConfigType;
  };
  ETag?: string;
};
