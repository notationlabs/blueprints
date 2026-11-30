import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteAccountPolicyCommand,
  DeleteRetentionPolicyCommand,
  PutAccountPolicyCommand,
  PutRetentionPolicyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import { caught, describe as read, destroy, groupName, logs } from "./helpers.ts";

const names: string[] = [];
const accountPolicies: string[] = [];
afterAll(async () => {
  for (const policyName of accountPolicies) {
    await logs.send(new DeleteAccountPolicyCommand({ policyName, policyType: "RETENTION_POLICY" }));
  }
  for (const name of names) await destroy(name);
});

async function create(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  return name;
}

const invalidRetention = {
  name: "InvalidParameterException",
  message:
    "Invalid retention value. Valid values are: [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653]",
  status: 400,
};

const missingGroup = {
  name: "ResourceNotFoundException",
  message: "The specified log group does not exist.",
  status: 400,
};

test("retentionInDays accepts the 22 listed values, shown at once, and refuses 0, 2, -1 and 3654", async () => {
  const name = await create("retention-values");
  const valid = [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653];
  for (const days of valid) {
    await logs.send(new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: days }));
    expect((await read(name))!.retentionInDays).toBe(days);
  }
  for (const days of [0, 2, -1, 3654]) {
    const error = await caught(() =>
      logs.send(new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: days })),
    );
    expect(error).toEqual(invalidRetention);
  }
  expect((await read(name))!.retentionInDays).toBe(3653);
});

test("DeleteRetentionPolicy removes retentionInDays from DescribeLogGroups at once", async () => {
  const name = await create("retention-delete");
  await logs.send(new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: 7 }));
  expect((await read(name))!.retentionInDays).toBe(7);
  await logs.send(new DeleteRetentionPolicyCommand({ logGroupName: name }));
  expect(await read(name)).not.toHaveProperty("retentionInDays");
});

test("DeleteRetentionPolicy succeeds on a group that has no retention", async () => {
  const name = await create("retention-delete-none");
  expect(await read(name)).not.toHaveProperty("retentionInDays");
  const response = await logs.send(new DeleteRetentionPolicyCommand({ logGroupName: name }));
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect(await read(name)).not.toHaveProperty("retentionInDays");
});

test("PutRetentionPolicy and DeleteRetentionPolicy refuse a missing group with ResourceNotFoundException", async () => {
  const name = groupName("retention-missing");
  const put = await caught(() =>
    logs.send(new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: 1 })),
  );
  expect(put).toEqual(missingGroup);
  const del = await caught(() => logs.send(new DeleteRetentionPolicyCommand({ logGroupName: name })));
  expect(del).toEqual(missingGroup);
  expect(await read(name)).toBeUndefined();
});

// The documented selection criteria syntax `LogGroupNamePrefix IN ["..."]` is
// refused with "Invalid SelectionCriteria"; `LogGroupNamePrefix = "..."` is accepted.
test("an account retention policy that selects the group does not change its retentionInDays or set retentionPolicyName at once", async () => {
  const prefix = groupName("retention-account");
  const name = `${prefix}/group`;
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  await logs.send(new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: 7 }));
  const policyName = `bp-retention-account-${prefix.split("/").pop()}`;
  const policy = {
    policyName,
    policyType: "RETENTION_POLICY" as const,
    policyDocument: JSON.stringify({ retentionInDays: 30, enforcementMode: "RETROACTIVE" }),
  };

  const refused = await caught(() =>
    logs.send(new PutAccountPolicyCommand({ ...policy, selectionCriteria: `LogGroupNamePrefix IN ["${prefix}"]`, dryRun: true })),
  );
  expect(refused).toEqual({ name: "InvalidParameterException", message: "Invalid SelectionCriteria", status: 400 });

  const selectionCriteria = `LogGroupNamePrefix = "${prefix}"`;
  const dryRun = await logs.send(new PutAccountPolicyCommand({ ...policy, selectionCriteria, dryRun: true }));
  expect(dryRun.dryRunResult!.totalMatchedLogGroups).toBe(1);
  expect(dryRun.dryRunResult!.topLogGroupsImpacted).toEqual([
    { logGroupName: name, currentRetention: "7", proposedRetention: "30", storedBytes: 0 },
  ]);

  accountPolicies.push(policyName);
  await logs.send(new PutAccountPolicyCommand({ ...policy, selectionCriteria }));
  const group = await read(name);
  expect(group!.retentionInDays).toBe(7);
  expect(group).not.toHaveProperty("retentionPolicyName");
});
