// Generated from vpc-origin.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "VpcOriginEndpointConfig.OriginProtocolPolicy": [
    "http-only",
    "match-viewer",
    "https-only",
  ],
  "VpcOriginEndpointConfig.OriginSslProtocols.Items": [
    "SSLv3",
    "TLSv1",
    "TLSv1.1",
    "TLSv1.2",
  ],
  "VpcOriginEndpointConfig.IpAddressType": ["ipv4", "dualstack"],
} as const;

/** The values of `VpcOriginEndpointConfig.OriginProtocolPolicy`. */
export type VpcOriginEndpointConfigOriginProtocolPolicy =
  (typeof values)["VpcOriginEndpointConfig.OriginProtocolPolicy"][number];

/** The values of `VpcOriginEndpointConfig.OriginSslProtocols.Items`. */
export type VpcOriginEndpointConfigOriginSslProtocolsItems =
  (typeof values)["VpcOriginEndpointConfig.OriginSslProtocols.Items"][number];

/** The values of `VpcOriginEndpointConfig.IpAddressType`. */
export type VpcOriginEndpointConfigIpAddressType =
  (typeof values)["VpcOriginEndpointConfig.IpAddressType"][number];

/** The CloudFront VPC origin, with the fields of all of its calls. */
export type VpcOrigin = {
  Id: string;
  Arn?: string;
  AccountId?: string;
  Status?: string;
  CreatedTime?: Date;
  LastModifiedTime?: Date;
  ETag?: string;
  VpcOriginEndpointConfig?: {
    Name?: string;
    Arn?: string;
    HTTPPort?: number;
    HTTPSPort?: number;
    OriginProtocolPolicy?: VpcOriginEndpointConfigOriginProtocolPolicy;
    OriginSslProtocols?: {
      Quantity?: number;
      Items?: Array<VpcOriginEndpointConfigOriginSslProtocolsItems>;
    };
    IpAddressType?: VpcOriginEndpointConfigIpAddressType;
  };
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
};
