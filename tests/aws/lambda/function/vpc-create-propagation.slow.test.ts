import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { iam } from "../../iam/helpers.ts";
import { failure, functions, name, roles } from "../helpers.ts";
import { network, vpcPermissions } from "./vpc.ts";

// Slow because the network can be deleted only once Lambda has released its
// network interfaces, which can take up to about 20 minutes after the
// functions are deleted. Lambda deletes them with the execution role, so the
// roles are deleted last: the afterAll hooks run last registered first.
const role = roles();
const net = network();
const createFunction = functions();

const NO_NETWORK_INTERFACE =
  "The provided execution role does not have permissions to call CreateNetworkInterface on EC2";

// Makes the call until it answers something other than the refusal
// `message`, waiting 2, 4, 8 and then 10 seconds between tries, for up to
// five minutes. Returns the answer, or the error, the milliseconds since the
// first try, and the number of refusals.
async function retryWhile(message: string, call: () => Promise<unknown>) {
  const start = Date.now();
  let refusals = 0;
  for (let wait = 2000; ; wait = Math.min(wait * 2, 10_000)) {
    let outcome: unknown;
    try {
      outcome = await call();
    } catch (error) {
      if (!(error instanceof AwsError)) throw error;
      outcome = error;
    }
    const refused = outcome instanceof AwsError && outcome.message === message;
    if (refused) refusals++;
    if (!refused || Date.now() - start > 300_000) {
      return { outcome, ms: Date.now() - start, refusals };
    }
    await sleep(wait);
  }
}

// Creates a role without EC2 permissions, checks that CreateFunction with
// the network is refused, gives the role the permissions, and retries the
// call at once and then with backoff until it is no longer refused.
async function createAfterGrant(label: string) {
  const Role = await role(label);
  const FunctionName = name(label);
  const create = () =>
    createFunction(label, Role, {
      FunctionName,
      VpcConfig: {
        SubnetIds: [net.SubnetId],
        SecurityGroupIds: [net.SecurityGroupId],
      },
    });
  expectError(await failure(create()), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidParameterValueException",
    status: 400,
    message: NO_NETWORK_INTERFACE,
  });
  await iam.putRolePolicy({
    RoleName: Role.split("/").pop()!,
    PolicyName: "granted",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: vpcPermissions,
    }),
  });
  const result = await retryWhile(NO_NETWORK_INTERFACE, create);
  console.log(
    `${label}: CreateNetworkInterface refusal cleared after ${result.ms}ms and ${result.refusals} refusals`,
  );
  return { ...result, FunctionName };
}

test("CreateFunction's refusal of a VPC for a new role that may not create network interfaces lasts some seconds after the role is given ec2:CreateNetworkInterface, and a retry with backoff creates the function", async () => {
  const { outcome, refusals } = await createAfterGrant("vpc-create-grant");
  expect(refusals).toBeGreaterThan(0);
  expect(outcome).not.toBeInstanceOf(Error);
  expect((outcome as { VpcConfig?: unknown }).VpcConfig).toEqual({
    SubnetIds: [net.SubnetId],
    SecurityGroupIds: [net.SecurityGroupId],
    VpcId: net.VpcId,
    Ipv6AllowedForDualStack: false,
  });
});
