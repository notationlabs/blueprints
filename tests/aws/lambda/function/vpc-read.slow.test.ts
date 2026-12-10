import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { functions, lambda, name, roles, waitReady } from "../helpers.ts";
import { network, vpcPermissions } from "./vpc.ts";

// Slow because the network can be deleted only once Lambda has released its
// network interfaces, which can take up to about 20 minutes after the
// function is deleted. Lambda deletes them with the execution role, so the
// role is deleted last: the afterAll hooks run last registered first.
const role = roles();
const net = network();
const createFunction = functions();

// The function's entry of ListFunctions.
async function listed(FunctionName: string) {
  let Marker: string | undefined;
  do {
    const page = await lambda.listFunctions({ Marker });
    const entry = page.Functions!.find((f) => f.FunctionName === FunctionName);
    if (entry) return entry;
    Marker = page.NextMarker;
  } while (Marker);
  throw new Error(`${FunctionName} is not listed`);
}

// VpcConfig as each read answers it, once the function is ready.
async function reads(FunctionName: string) {
  const config = await waitReady(FunctionName);
  const { Configuration } = await lambda.getFunction({ FunctionName });
  const entry = await listed(FunctionName);
  return [config.VpcConfig, Configuration!.VpcConfig, entry.VpcConfig];
}

test("each read of a VPC function answers VpcConfig with SubnetIds, SecurityGroupIds, VpcId and Ipv6AllowedForDualStack false, and once UpdateFunctionConfiguration removes the VPC, with empty lists, VpcId '' and Ipv6AllowedForDualStack false", async () => {
  const Role = await role("vpc-read", vpcPermissions);
  // A function created just after its role is given EC2 permissions can end
  // Failed with StateReasonCode InsufficientRolePermissions, so this one
  // waits for the role's permissions to reach Lambda.
  await sleep(60_000);
  const joined = {
    SubnetIds: [net.SubnetId],
    SecurityGroupIds: [net.SecurityGroupId],
    VpcId: net.VpcId,
    Ipv6AllowedForDualStack: false,
  };
  const created = await createFunction("vpc-read", Role, {
    FunctionName: name("vpc-read"),
    VpcConfig: {
      SubnetIds: [net.SubnetId],
      SecurityGroupIds: [net.SecurityGroupId],
    },
  });
  const FunctionName = created.FunctionName!;
  expect(created.State).toBe("Pending");
  expect(created.VpcConfig).toEqual(joined);
  for (const read of await reads(FunctionName)) expect(read).toEqual(joined);

  const left = {
    SubnetIds: [],
    SecurityGroupIds: [],
    VpcId: "",
    Ipv6AllowedForDualStack: false,
  };
  const updated = await lambda.updateFunctionConfiguration({
    FunctionName,
    VpcConfig: { SubnetIds: [], SecurityGroupIds: [] },
  });
  expect(updated.VpcConfig).toEqual(left);
  for (const read of await reads(FunctionName)) expect(read).toEqual(left);
});
