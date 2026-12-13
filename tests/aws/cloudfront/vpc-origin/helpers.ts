import { setTimeout as sleep } from "node:timers/promises";
import { EC2 } from "@aws-sdk/client-ec2";
import { STS } from "@aws-sdk/client-sts";
import {
  AwsError,
  AwsNetworkError,
  CloudFront,
  type CreateVpcOriginInput,
  type GetVpcOriginOutput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { credentials, name, region } from "../helpers.ts";

export const cloudfront = new CloudFront({ region, credentials });
// The account's service control policy denies EC2 outside the region of
// .env, eu-north-1, which has VPC origins.
export const networkRegion = process.env.AWS_REGION!;
export const ec2 = new EC2({ region: networkRegion, credentials });

/** The ID of the account of the admin credentials. */
export async function accountId(): Promise<string> {
  const sts = new STS({ region, credentials });
  return (await sts.getCallerIdentity({})).Account!;
}

/** An ID in the format of a VPC origin's that no VPC origin has. */
export const missingId = "vo_AAAAAAAAAAAAAAAAAAAAAA";

/** The tag that marks what these tests create in EC2, to find leftovers. */
export const TAG = { Key: "bp-test", Value: "cloudfront-vpc-origin" };

// Awaits a call that must fail and returns the error that AWS answered with.
// Throws any other error, and fails when the call succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

/**
 * Makes the call that `call` starts, again while CloudFront answers
 * Throttling. The lanes that test CloudFront at the same time share the
 * account's rate limits.
 */
export async function unthrottled<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "Throttling" || attempt >= 20) throw error;
      await sleep(2000 + Math.random() * 3000);
    }
  }
}

// The client returns the SDK's response as it is. Its output types leave out
// the SDK's `$metadata`.
export function withoutMetadata<T extends object>(response: T): T {
  const { $metadata, ...rest } = response as T & { $metadata?: unknown };
  return rest as T;
}

/** A VPC with an internet gateway and a subnet, and EC2 instances in it. */
export interface Network {
  vpcId: string;
  igwId: string;
  subnetId: string;
  instanceIds: string[];
  /** The ARNs of the instances, which a VPC origin takes as its Arn. */
  instanceArns: string[];
}

const tagged = (ResourceType: string, label: string) =>
  [
    {
      ResourceType,
      Tags: [TAG, { Key: "Name", Value: name(label) }],
    },
  ] as never;

/**
 * Makes a VPC with IPv6, an internet gateway, which a VPC origin needs, a
 * subnet with IPv6, and `count` t3.micro instances in the subnet without public
 * addresses, and waits until they run. Each instance is billed while it runs.
 */
export async function createNetwork(count: number): Promise<Network> {
  const account = await accountId();
  const vpc = await ec2.createVpc({
    CidrBlock: "10.77.0.0/16",
    AmazonProvidedIpv6CidrBlock: true,
    TagSpecifications: tagged("vpc", "vpco"),
  });
  const vpcId = vpc.Vpc!.VpcId!;
  const network: Network = {
    vpcId,
    igwId: "",
    subnetId: "",
    instanceIds: [],
    instanceArns: [],
  };
  try {
    const igw = await ec2.createInternetGateway({
      TagSpecifications: tagged("internet-gateway", "vpco"),
    });
    network.igwId = igw.InternetGateway!.InternetGatewayId!;
    await ec2.attachInternetGateway({
      InternetGatewayId: network.igwId,
      VpcId: vpcId,
    });
    let ipv6: string | undefined;
    for (let i = 0; i < 30 && !ipv6; i++) {
      const read = await ec2.describeVpcs({ VpcIds: [vpcId] });
      const block = read.Vpcs![0]!.Ipv6CidrBlockAssociationSet?.find(
        (b) => b.Ipv6CidrBlockState?.State === "associated",
      );
      ipv6 = block?.Ipv6CidrBlock;
      if (!ipv6) await sleep(2000);
    }
    const subnet = await ec2.createSubnet({
      VpcId: vpcId,
      CidrBlock: "10.77.1.0/24",
      // The first /64 of the VPC's /56.
      Ipv6CidrBlock: ipv6!.replace("/56", "/64"),
      AvailabilityZoneId: `${(await ec2.describeAvailabilityZones({})).AvailabilityZones![0]!.ZoneId}`,
      TagSpecifications: tagged("subnet", "vpco"),
    });
    network.subnetId = subnet.Subnet!.SubnetId!;
    const images = await ec2.describeImages({
      Owners: ["amazon"],
      Filters: [
        { Name: "name", Values: ["al2023-ami-2023.*-kernel-6.1-x86_64"] },
        { Name: "state", Values: ["available"] },
      ],
    });
    const image = images
      .Images!.sort((a, b) => b.CreationDate!.localeCompare(a.CreationDate!))
      .at(0)!;
    const run = await ec2.runInstances({
      ImageId: image.ImageId!,
      InstanceType: "t3.micro",
      MinCount: count,
      MaxCount: count,
      SubnetId: network.subnetId,
      Ipv6AddressCount: 1,
      TagSpecifications: tagged("instance", "vpco"),
    });
    network.instanceIds = run.Instances!.map((i) => i.InstanceId!);
    network.instanceArns = network.instanceIds.map(
      (id) => `arn:aws:ec2:${networkRegion}:${account}:instance/${id}`,
    );
    for (;;) {
      const read = await ec2.describeInstances({
        InstanceIds: network.instanceIds,
      });
      const states = read.Reservations!.flatMap((r) =>
        r.Instances!.map((i) => i.State!.Name),
      );
      if (states.every((s) => s === "running")) break;
      await sleep(5000);
    }
    return network;
  } catch (error) {
    await deleteNetwork(network);
    throw error;
  }
}

/**
 * Deletes what createNetwork made, and the security group that CloudFront
 * makes in the VPC for VPC origins, which stays after they are deleted. Call
 * it after the VPC origins are deleted.
 */
export async function deleteNetwork(network: Network): Promise<void> {
  if (network.instanceIds.length) {
    await ec2.terminateInstances({ InstanceIds: network.instanceIds });
    for (;;) {
      const read = await ec2.describeInstances({
        InstanceIds: network.instanceIds,
      });
      const states = read.Reservations!.flatMap((r) =>
        r.Instances!.map((i) => i.State!.Name),
      );
      if (states.every((s) => s === "terminated")) break;
      await sleep(5000);
    }
  }
  // CloudFront's network interfaces can stay in the VPC for a while after
  // its VPC origins are deleted, and keep its security group in use.
  const deadline = Date.now() + 20 * 60_000;
  for (;;) {
    try {
      const groups = await ec2.describeSecurityGroups({
        Filters: [{ Name: "vpc-id", Values: [network.vpcId] }],
      });
      for (const group of groups.SecurityGroups!) {
        if (group.GroupName === "default") continue;
        await ec2.deleteSecurityGroup({ GroupId: group.GroupId! });
      }
      if (network.subnetId) {
        await ec2.deleteSubnet({ SubnetId: network.subnetId });
        network.subnetId = "";
      }
      if (network.igwId) {
        await ec2.detachInternetGateway({
          InternetGatewayId: network.igwId,
          VpcId: network.vpcId,
        });
        await ec2.deleteInternetGateway({ InternetGatewayId: network.igwId });
        network.igwId = "";
      }
      await ec2.deleteVpc({ VpcId: network.vpcId });
      return;
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await sleep(15_000);
    }
  }
}

/** The input of a VPC origin of the instance `Arn` with HTTP only. */
export function endpoint(
  Arn: string,
  label = "vpco",
): CreateVpcOriginInput["VpcOriginEndpointConfig"] {
  return {
    Name: name(label),
    Arn,
    HTTPPort: 80,
    HTTPSPort: 443,
    OriginProtocolPolicy: "http-only",
  };
}

/**
 * Reads the VPC origin until its Status is no longer Deploying, and returns
 * the read and how long it took, in seconds.
 */
export async function untilDeployed(
  Id: string,
): Promise<{ read: GetVpcOriginOutput; seconds: number }> {
  const start = Date.now();
  for (;;) {
    const read = await unthrottled(() => cloudfront.getVpcOrigin({ Id }));
    if (read.VpcOrigin!.Status !== "Deploying") {
      return { read, seconds: Math.round((Date.now() - start) / 1000) };
    }
    await sleep(15_000);
  }
}

/**
 * Deletes a VPC origin once it is deployed, and waits until GetVpcOrigin
 * answers EntityNotFound. Ignores one that doesn't exist.
 */
export async function destroyVpcOrigin(Id: string): Promise<void> {
  const deadline = Date.now() + 30 * 60_000;
  for (;;) {
    try {
      const { read } = await untilDeployed(Id);
      await unthrottled(() =>
        cloudfront.deleteVpcOrigin({ Id, IfMatch: read.ETag! }),
      );
      break;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "EntityNotFound") return;
      if (Date.now() > deadline) throw error;
      await sleep(15_000);
    }
  }
  for (;;) {
    try {
      await unthrottled(() => cloudfront.getVpcOrigin({ Id }));
    } catch (error) {
      if ((error as { code?: string }).code === "EntityNotFound") return;
      throw error;
    }
    if (Date.now() > deadline) throw new Error(`${Id} wasn't deleted`);
    await sleep(15_000);
  }
}
