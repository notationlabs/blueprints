// Generated from anycast-ip-list.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  IpAddressType: ["ipv4", "ipv6", "dualstack"],
  "IpamCidrConfigs[].Status": [
    "provisioned",
    "failed-provision",
    "provisioning",
    "deprovisioned",
    "failed-deprovision",
    "deprovisioning",
    "advertised",
    "failed-advertise",
    "advertising",
    "withdrawn",
    "failed-withdraw",
    "withdrawing",
  ],
  Status: ["Deploying", "Deployed", "Failed"],
} as const;

/** The values of `IpAddressType`. */
export type AnycastIpListIpAddressType = (typeof values.IpAddressType)[number];

/** The values of `IpamCidrConfigs[].Status`. */
export type AnycastIpListIpamCidrConfigsStatus =
  (typeof values)["IpamCidrConfigs[].Status"][number];

/** The values of `Status`. */
export type AnycastIpListStatus = (typeof values.Status)[number];

/** The CloudFront Anycast static IP list, with the fields of all of its calls. */
export type AnycastIpList = {
  Id: string;
  Arn?: string;
  Name?: string;
  IpCount?: number;
  IpAddressType?: AnycastIpListIpAddressType;
  IpamCidrConfigs?: Array<{
    Cidr?: string;
    IpamPoolArn?: string;
    AnycastIp?: string;
    Status?: AnycastIpListIpamCidrConfigsStatus;
  }>;
  Tags?: { Items?: Array<{ Key?: string; Value?: string }> };
  Status?: AnycastIpListStatus;
  AnycastIps?: Array<string>;
  LastModifiedTime?: Date;
  ETag?: string;
};
