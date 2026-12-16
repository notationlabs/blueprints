import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { iam } from "../../iam/helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  roles,
  waitReady,
} from "../helpers.ts";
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

const vpcConfig = () => ({
  SubnetIds: [net.SubnetId],
  SecurityGroupIds: [net.SecurityGroupId],
});

async function checkGrant(Role: string, call: () => Promise<unknown>) {
  expectError(await failure(call()), AwsInvalidInputError, {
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
  const { outcome, ms, refusals } = await retryWhile(
    NO_NETWORK_INTERFACE,
    call,
  );
  console.log(
    `CreateNetworkInterface refusal cleared after ${ms}ms and ${refusals} refusals`,
  );
  expect(refusals).toBeGreaterThan(0);
  expect(outcome).not.toBeInstanceOf(Error);
  expect((outcome as { VpcConfig?: unknown }).VpcConfig).toEqual({
    ...vpcConfig(),
    VpcId: net.VpcId,
    Ipv6AllowedForDualStack: false,
  });
}

test("CreateFunction's refusal of a VPC for a new role that may not create network interfaces lasts some seconds after the role is given ec2:CreateNetworkInterface, and a retry with backoff creates the function", async () => {
  const Role = await role("vpc-create-grant");
  const FunctionName = name("vpc-create-grant");
  await checkGrant(Role, () =>
    createFunction("vpc-create-grant", Role, {
      FunctionName,
      VpcConfig: vpcConfig(),
    }),
  );
});

// Lambda can allocate an interface even when it rejects a stale RevisionId.
// Give the function a real VPC configuration so deletion releases the interface.
test("UpdateFunctionConfiguration retries after the role gains ec2:CreateNetworkInterface and attaches the function to the test VPC", async () => {
  const Role = await role("vpc-grant");
  const { FunctionName } = await createFunction("vpc-grant", Role);
  await waitReady(FunctionName!);
  await checkGrant(Role, () =>
    lambda.updateFunctionConfiguration({
      FunctionName: FunctionName!,
      VpcConfig: vpcConfig(),
    }),
  );
  const config = await waitReady(FunctionName!);
  expect(config.LastUpdateStatus).toBe("Successful");
  expect(config.VpcConfig?.VpcId).toBe(net.VpcId);
});
