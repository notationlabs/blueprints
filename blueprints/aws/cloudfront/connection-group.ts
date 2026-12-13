// Generated from connection-group.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The CloudFront connection group, with the fields of all of its calls. */
export type ConnectionGroup = {
  Id: string;
  Name?: string;
  Arn?: string;
  RoutingEndpoint?: string;
  Ipv6Enabled?: boolean;
  Enabled?: boolean;
  AnycastIpListId?: string;
  ViewerFallback?: { DistributionId?: string };
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: string;
  IsDefault?: boolean;
  CreatedTime?: Date;
  LastModifiedTime?: Date;
  ETag?: string;
};
