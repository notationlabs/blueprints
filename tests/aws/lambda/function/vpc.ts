import { setTimeout as sleep } from "node:timers/promises";
import { EC2 } from "@aws-sdk/client-ec2";
import { afterAll, beforeAll } from "vitest";
import { name, region } from "../helpers.ts";

// The tests' user, e2euser, may not create or delete a VPC, a subnet or a
// security group, so this file makes them with the admin keys,
// AWS_ADMIN_ACCESS_KEY_ID and AWS_ADMIN_SECRET_ACCESS_KEY in .env. The admin
// keys make only these calls, on resources named and tagged bp-. Every
// Lambda call, and the execution role, is made with the tests' user.
export const admin = {
  region,
  credentials: {
    accessKeyId: process.env.AWS_ADMIN_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_ADMIN_SECRET_ACCESS_KEY!,
  },
};

const ec2 = new EC2(admin);

// Lambda keeps its network interfaces in the subnet for up to about 20
// minutes after the function's VPC is removed or the function is deleted, and
// the security group and subnet can't be deleted until they are gone. Lambda
// deletes them with the function's execution role, so the role is kept until
// the network is deleted: in runs that deleted the role first, they stayed
// `available` for more than 40 minutes.
const RELEASE_MS = 40 * 60_000;

/**
 * The permissions of the managed policy AWSLambdaVPCAccessExecutionRole,
 * without its CloudWatch Logs permissions, for a function's execution role.
 */
export const vpcPermissions = [
  {
    Effect: "Allow",
    Action: [
      "ec2:CreateNetworkInterface",
      "ec2:DescribeNetworkInterfaces",
      "ec2:DescribeSubnets",
      "ec2:DeleteNetworkInterface",
      "ec2:AssignPrivateIpAddresses",
      "ec2:UnassignPrivateIpAddresses",
    ],
    Resource: "*",
  },
];

/** A new VPC with one subnet and one security group, for VPC functions. */
export interface Network {
  VpcId: string;
  SubnetId: string;
  SecurityGroupId: string;
}

const tags = (
  resourceType: "vpc" | "subnet" | "security-group",
  Name: string,
) => [{ ResourceType: resourceType, Tags: [{ Key: "Name", Value: Name }] }];

/**
 * Makes a network in beforeAll, with the admin keys, and deletes it after the
 * file's tests, waiting for Lambda to release its network interfaces. Call it
 * after `roles()` and before `functions()`, so that the functions are deleted
 * before the network and the roles after it. The returned object is filled in
 * once beforeAll has run.
 */
export function network(): Network {
  const made: Partial<Network> = {};
  beforeAll(async () => {
    const Name = name("vpc");
    const { Vpc } = await ec2.createVpc({
      CidrBlock: "10.88.0.0/16",
      TagSpecifications: tags("vpc", Name),
    });
    made.VpcId = Vpc!.VpcId!;
    const { AvailabilityZones } = await ec2.describeAvailabilityZones({});
    const { Subnet } = await ec2.createSubnet({
      VpcId: made.VpcId,
      CidrBlock: "10.88.1.0/24",
      AvailabilityZone: AvailabilityZones![0]!.ZoneName!,
      TagSpecifications: tags("subnet", Name),
    });
    made.SubnetId = Subnet!.SubnetId!;
    const { GroupId } = await ec2.createSecurityGroup({
      VpcId: made.VpcId,
      GroupName: Name,
      Description: "bp- Lambda tests",
      TagSpecifications: tags("security-group", Name),
    });
    made.SecurityGroupId = GroupId!;
  });
  afterAll(async () => {
    const start = Date.now();
    if (made.SecurityGroupId) {
      await retryWhileInUse(start, () =>
        ec2.deleteSecurityGroup({ GroupId: made.SecurityGroupId }),
      );
    }
    if (made.SubnetId) {
      await retryWhileInUse(start, () =>
        ec2.deleteSubnet({ SubnetId: made.SubnetId }),
      );
    }
    if (made.VpcId) await ec2.deleteVpc({ VpcId: made.VpcId });
    console.log(`network deleted after ${Date.now() - start}ms`);
  }, RELEASE_MS + 120_000);
  return made as Network;
}

// Makes the call until EC2 stops refusing it for a network interface that
// is still in use, for up to RELEASE_MS since `start`.
async function retryWhileInUse(start: number, call: () => Promise<unknown>) {
  for (;;) {
    try {
      await call();
      return;
    } catch (error) {
      const code = (error as { name?: string }).name;
      const inUse =
        code === "DependencyViolation" || code === "InvalidGroup.InUse";
      if (!inUse || Date.now() - start > RELEASE_MS) throw error;
      await sleep(30_000);
    }
  }
}
