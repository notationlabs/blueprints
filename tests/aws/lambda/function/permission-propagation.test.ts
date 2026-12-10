import { setTimeout as sleep } from "node:timers/promises";
import { EC2 } from "@aws-sdk/client-ec2";
import { SQS } from "@aws-sdk/client-sqs";
import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { iam } from "../../iam/helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  region,
  roles,
  waitReady,
} from "../helpers.ts";
import { cleanups } from "./helpers-resources.ts";

const sqs = new SQS({ region });
// Registered before `functions()`, so that the functions are deleted first.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

const NO_SEND =
  "The provided execution role does not have permissions to call SendMessage on SQS";

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

// Creates an SQS queue, deleted after the file's tests, and returns its ARN.
async function createQueue(label: string): Promise<string> {
  const { QueueUrl } = await sqs.createQueue({ QueueName: name(label) });
  cleanup(() => sqs.deleteQueue({ QueueUrl }));
  const { Attributes } = await sqs.getQueueAttributes({
    QueueUrl,
    AttributeNames: ["QueueArn"],
  });
  return Attributes!.QueueArn!;
}

// Gives the role an inline policy with the statements.
async function grant(
  roleArn: string,
  statements: Array<Record<string, unknown>>,
) {
  await iam.putRolePolicy({
    RoleName: roleArn.split("/").pop()!,
    PolicyName: "granted",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: statements,
    }),
  });
}

// Makes the call until it answers something other than the refusal
// `message`, waiting 2, 4, 8 and then 10 seconds between tries, for up to
// five minutes. Returns the answer, or the error, and the milliseconds since
// the first try.
async function retryWhile(message: string, call: () => Promise<unknown>) {
  const start = Date.now();
  for (let wait = 2000; ; wait = Math.min(wait * 2, 10_000)) {
    let outcome: unknown;
    try {
      outcome = await call();
    } catch (error) {
      if (!(error instanceof AwsError)) throw error;
      outcome = error;
    }
    const refused = outcome instanceof AwsError && outcome.message === message;
    if (!refused || Date.now() - start > 300_000) {
      return { outcome, ms: Date.now() - start };
    }
    await sleep(wait);
  }
}

test("CreateFunction's refusal of a dead-letter queue that the role may not send to clears once the role is given sqs:SendMessage: a retry with backoff creates the function", async () => {
  const queue = await createQueue("dlq-grant");
  const Role = await role("dlq-grant");
  const FunctionName = name("dlq-grant");
  const create = () =>
    createFunction("dlq-grant", Role, {
      FunctionName,
      DeadLetterConfig: { TargetArn: queue },
    });
  expectError(await failure(create()), AwsInvalidInputError, invalid(NO_SEND));

  await grant(Role, [
    { Effect: "Allow", Action: "sqs:SendMessage", Resource: queue },
  ]);
  const { outcome, ms } = await retryWhile(NO_SEND, create);
  console.log(`SendMessage refusal cleared after ${ms}ms`);
  expect(outcome).not.toBeInstanceOf(Error);
  expect((outcome as { DeadLetterConfig?: unknown }).DeadLetterConfig).toEqual({
    TargetArn: queue,
  });
});

const NO_NETWORK_INTERFACE =
  "The provided execution role does not have permissions to call CreateNetworkInterface on EC2";

// The tests' user may not create a VPC, so this test names a subnet and the
// security group of the account's default VPC, which it only reads. Each
// update sends a RevisionId that isn't the function's, which Lambda checks
// after the role's permissions: every call is refused, the function never
// joins the VPC, and no network interface is added to the default VPC.
test("UpdateFunctionConfiguration's refusal of a VPC for a role that may not create network interfaces lasts some seconds after the role is given ec2:CreateNetworkInterface, and a retry with backoff gets past it", async () => {
  const ec2 = new EC2({ region });
  const { Subnets } = await ec2.describeSubnets({
    Filters: [{ Name: "default-for-az", Values: ["true"] }],
  });
  const subnet = Subnets![0]!;
  const { SecurityGroups } = await ec2.describeSecurityGroups({
    Filters: [
      { Name: "vpc-id", Values: [subnet.VpcId!] },
      { Name: "group-name", Values: ["default"] },
    ],
  });
  const Role = await role("vpc-grant");
  const { FunctionName } = await createFunction("vpc-grant", Role);
  await waitReady(FunctionName!);
  const update = () =>
    lambda.updateFunctionConfiguration({
      FunctionName: FunctionName!,
      VpcConfig: {
        SubnetIds: [subnet.SubnetId!],
        SecurityGroupIds: [SecurityGroups![0]!.GroupId!],
      },
      RevisionId: "00000000-0000-0000-0000-000000000000",
    });
  expectError(
    await failure(update()),
    AwsInvalidInputError,
    invalid(NO_NETWORK_INTERFACE),
  );

  await grant(Role, [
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
  ]);
  // The first try is made at once, so a refusal that lasts any time is seen.
  let refusals = 0;
  const { outcome, ms } = await retryWhile(NO_NETWORK_INTERFACE, () =>
    update().catch((error: unknown) => {
      if (error instanceof AwsError && error.message === NO_NETWORK_INTERFACE) {
        refusals++;
      }
      throw error;
    }),
  );
  console.log(
    `CreateNetworkInterface refusal cleared after ${ms}ms and ${refusals} refusals`,
  );
  expect(refusals).toBeGreaterThan(0);
  // Past the check, Lambda compares the RevisionId.
  expectError(outcome as AwsError, AwsPreconditionError, {
    kind: "refused",
    code: "PreconditionFailedException",
    status: 412,
    message:
      "The Revision Id provided does not match the latest Revision Id. Call the GetFunction/GetAlias API to retrieve the latest Revision Id",
  });
  const config = await lambda.getFunctionConfiguration({
    FunctionName: FunctionName!,
  });
  expect(config).not.toHaveProperty("VpcConfig.VpcId");
});
