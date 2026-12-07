import { afterAll, expect, test } from "vitest";
import type { LogGroupRetentionInDays } from "../../../../blueprints/aws/cloudwatch-logs/log-group.ts";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  httpStatus,
  logs,
  missingGroup,
  sdk,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
const accountPolicies: string[] = [];
afterAll(async () => {
  for (const policyName of accountPolicies) {
    await sdk.deleteAccountPolicy({
      policyName,
      policyType: "RETENTION_POLICY",
    });
  }
  for (const name of names) await destroy(name);
});

async function create(label: string): Promise<string> {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  return name;
}

const invalidRetention = {
  kind: "invalid input",
  code: "InvalidParameterException",
  status: 400,
  message:
    "Invalid retention value. Valid values are: [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653]",
  callMayHaveApplied: false,
};

test("retentionInDays accepts the 22 listed values, shown at once, and refuses 0, 2, -1 and 3654", async () => {
  const name = await create("retention-values");
  const valid: LogGroupRetentionInDays[] = [
    1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827,
    2192, 2557, 2922, 3288, 3653,
  ];
  for (const days of valid) {
    await logs.putRetentionPolicy({
      logGroupName: name,
      retentionInDays: days,
    });
    expect((await read(name))!.retentionInDays).toBe(days);
  }
  for (const days of [0, 2, -1, 3654]) {
    const error = await failure(
      logs.putRetentionPolicy({
        logGroupName: name,
        retentionInDays: days as never,
      }),
    );
    expectError(error, AwsInvalidInputError, invalidRetention);
  }
  expect((await read(name))!.retentionInDays).toBe(3653);
});

test("DeleteRetentionPolicy removes retentionInDays from DescribeLogGroups at once", async () => {
  const name = await create("retention-delete");
  await logs.putRetentionPolicy({ logGroupName: name, retentionInDays: 7 });
  expect((await read(name))!.retentionInDays).toBe(7);
  await logs.deleteRetentionPolicy({ logGroupName: name });
  expect(await read(name)).not.toHaveProperty("retentionInDays");
});

test("DeleteRetentionPolicy succeeds on a group that has no retention", async () => {
  const name = await create("retention-delete-none");
  expect(await read(name)).not.toHaveProperty("retentionInDays");
  const response = await logs.deleteRetentionPolicy({ logGroupName: name });
  expect(httpStatus(response)).toBe(200);
  expect(await read(name)).not.toHaveProperty("retentionInDays");
});

test("PutRetentionPolicy and DeleteRetentionPolicy refuse a missing group with ResourceNotFoundException", async () => {
  const name = groupName("retention-missing");
  const put = await failure(
    logs.putRetentionPolicy({ logGroupName: name, retentionInDays: 1 }),
  );
  expectError(put, AwsNotFoundError, missingGroup);
  const del = await failure(logs.deleteRetentionPolicy({ logGroupName: name }));
  expectError(del, AwsNotFoundError, missingGroup);
  expect(await read(name)).toBeUndefined();
});

// The selection criteria match only this test's log group.
test("an account retention policy that selects the group does not change its retentionInDays or set retentionPolicyName at once", async () => {
  const prefix = groupName("retention-account");
  const name = `${prefix}/group`;
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  await logs.putRetentionPolicy({ logGroupName: name, retentionInDays: 7 });
  const policyName = `bp-retention-account-${prefix.split("/").pop()}`;
  const policy = {
    policyName,
    policyType: "RETENTION_POLICY" as const,
    policyDocument: JSON.stringify({
      retentionInDays: 30,
      enforcementMode: "RETROACTIVE",
    }),
    selectionCriteria: `LogGroupNamePrefix = "${prefix}"`,
  };

  accountPolicies.push(policyName);
  await sdk.putAccountPolicy(policy);
  const group = await read(name);
  expect(group!.retentionInDays).toBe(7);
  expect(group).not.toHaveProperty("retentionPolicyName");
});
