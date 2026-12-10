import { EC2 } from "@aws-sdk/client-ec2";
import { beforeAll, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, region, roles } from "../helpers.ts";

// The tests' user may not create a VPC, so these tests name a subnet and the
// security group of the account's default VPC, which they only read. Each
// call that names them is refused, and is made either with a role that may
// not create network interfaces or without subnets, so that even a call that
// was accepted couldn't add a network interface to the default VPC.
const ec2 = new EC2({ region });
const role = roles();
const createFunction = functions();

const vpcPermissions = [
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

const MISSING_SUBNET = "subnet-0123456789abcdef0";

let subnet: string;
let group: string;

beforeAll(async () => {
  const { Subnets } = await ec2.describeSubnets({
    Filters: [{ Name: "default-for-az", Values: ["true"] }],
  });
  subnet = Subnets![0]!.SubnetId!;
  const { SecurityGroups } = await ec2.describeSecurityGroups({
    Filters: [
      { Name: "vpc-id", Values: [Subnets![0]!.VpcId!] },
      { Name: "group-name", Values: ["default"] },
    ],
  });
  group = SecurityGroups![0]!.GroupId!;
});

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

const coexist = invalid(
  "SubnetIds and SecurityIds must coexist or be both empty list.",
);

test("CreateFunction refuses a subnet that doesn't exist with InvalidParameterValueException (400) that gives EC2's InvalidSubnetID.NotFound, for a role with or without EC2 permissions", async () => {
  for (const Role of [await role("vpc", vpcPermissions), await role("vpc")]) {
    expectError(
      await failure(
        createFunction("vpc-subnet", Role, {
          VpcConfig: {
            SubnetIds: [MISSING_SUBNET],
            SecurityGroupIds: [group],
          },
        }),
      ),
      AwsInvalidInputError,
      invalid(
        `Error occurred while DescribeSubnets. EC2 Error Code: InvalidSubnetID.NotFound. EC2 Error Message: The subnet ID '${MISSING_SUBNET}' does not exist`,
      ),
    );
  }
});

// Lambda describes the security groups before the subnets.
test("CreateFunction refuses a security group that doesn't exist with InvalidParameterValueException (400) that gives EC2's InvalidGroup.NotFound, or InvalidGroupId.Malformed for an ID of 17 hex digits, before it looks at the subnets", async () => {
  const Role = await role("vpc-group", vpcPermissions);
  const refusal = (SecurityGroupIds: string[]) =>
    failure(
      createFunction("vpc-group", Role, {
        VpcConfig: { SubnetIds: [MISSING_SUBNET], SecurityGroupIds },
      }),
    );
  expectError(
    await refusal(["sg-12345678"]),
    AwsInvalidInputError,
    invalid(
      "Error occurred while DescribeSecurityGroups. EC2 Error Code: InvalidGroup.NotFound. EC2 Error Message: The security group 'sg-12345678' does not exist",
    ),
  );
  expectError(
    await refusal(["sg-0123456789abcdef0"]),
    AwsInvalidInputError,
    invalid(
      'Error occurred while DescribeSecurityGroups. EC2 Error Code: InvalidGroupId.Malformed. EC2 Error Message: Invalid id: "sg-0123456789abcdef0"',
    ),
  );
});

test("CreateFunction refuses security groups without subnets, or subnets without security groups, with InvalidParameterValueException (400) 'SubnetIds and SecurityIds must coexist or be both empty list.'", async () => {
  const bare = await role("vpc-coexist");
  const Role = await role("vpc-coexist", vpcPermissions);
  const cases: Array<
    [string, { SubnetIds?: string[]; SecurityGroupIds?: string[] }]
  > = [
    [Role, { SecurityGroupIds: [group] }],
    [Role, { SubnetIds: [], SecurityGroupIds: [group] }],
    [bare, { SecurityGroupIds: [group] }],
    [bare, { SubnetIds: [subnet] }],
    [bare, { SubnetIds: [subnet], SecurityGroupIds: [] }],
  ];
  for (const [role, VpcConfig] of cases) {
    expectError(
      await failure(createFunction("vpc-coexist", role, { VpcConfig })),
      AwsInvalidInputError,
      coexist,
    );
  }
});

test("CreateFunction refuses a subnet and security group that exist, for a role that may not create network interfaces, with InvalidParameterValueException (400)", async () => {
  const Role = await role("vpc-denied");
  expectError(
    await failure(
      createFunction("vpc-denied", Role, {
        VpcConfig: { SubnetIds: [subnet], SecurityGroupIds: [group] },
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "The provided execution role does not have permissions to call CreateNetworkInterface on EC2",
    ),
  );
});
