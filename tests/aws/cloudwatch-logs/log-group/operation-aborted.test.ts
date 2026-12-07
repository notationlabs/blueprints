import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  describe,
  destroy,
  groupName,
  logs,
  type LogGroup,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const aborted = {
  kind: "retry",
  code: "OperationAbortedException",
  status: 400,
  message:
    "A conflicting operation is currently in progress against this resource. Please try again.",
};
// The retention values that the concurrent PutRetentionPolicy calls set.
const days = [
  1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827,
  2192, 2557, 2922,
] as const;
const throttled = {
  kind: "retry",
  code: "ThrottlingException",
  message: "Rate exceeded",
};

test("concurrent PutRetentionPolicy calls on one log group are partly refused with OperationAbortedException (400)", async () => {
  const name = groupName("aborted");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  const results = await Promise.allSettled(
    days.map((retentionInDays) =>
      logs.putRetentionPolicy({ logGroupName: name, retentionInDays }),
    ),
  );
  const errors = results.flatMap((result) =>
    result.status === "rejected"
      ? [matchError(result.reason, logs.putRetentionPolicy)]
      : [],
  );
  expect(errors.length).toBeLessThan(days.length);
  expect(errors).toContainEqual(aborted);
  // Bursts also hit the request rate limit, which the SDK retries before giving up.
  for (const error of errors) {
    expect([aborted, throttled]).toContainEqual(error);
  }
});

// PutResourcePolicy and DeleteResourcePolicy list the same entry.
const conflict = {
  kind: "refused",
  code: "OperationAbortedException",
  status: 400,
  message:
    "A conflicting operation is currently in progress against this resource. Please try again.",
  callMayHaveApplied: false,
};

// The error of a DeleteResourcePolicy call on a group that has no policy. AWS
// sends the same code and message when the group doesn't exist, so the call's
// entry for them has the kind `not found`. The groups here exist, so the test
// checks the code and message, not the kind.
const noPolicy = {
  code: "ResourceNotFoundException",
  status: 400,
  message: "No policy found for ResourceArn",
};

async function newGroup(label: string) {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  return (await describe(name))!;
}

function documentFor(group: LogGroup) {
  return JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { Service: "delivery.logs.amazonaws.com" },
        Action: ["logs:PutLogEvents"],
        Resource: group.arn,
      },
    ],
  });
}

const putPolicy = (group: LogGroup, expectedRevisionId?: string) =>
  logs.putResourcePolicy({
    resourceArn: group.logGroupArn,
    policyDocument: documentFor(group),
    expectedRevisionId,
  });

async function revision(group: LogGroup) {
  const { resourcePolicies } = await logs.describeResourcePolicies({
    resourceArn: group.logGroupArn,
    policyScope: "RESOURCE",
  });
  return resourcePolicies?.[0]?.revisionId;
}

// The revisionIds of the calls that succeeded, and the entries that the
// failures matched.
function settle(
  results: PromiseSettledResult<{ revisionId?: string }>[],
  call: typeof logs.putResourcePolicy | typeof logs.deleteResourcePolicy,
) {
  return {
    succeeded: results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value.revisionId] : [],
    ),
    errors: results.flatMap((result) =>
      result.status === "rejected" ? [matchError(result.reason, call)] : [],
    ),
  };
}

test("of 10 concurrent first PutResourcePolicy calls on one log group, one succeeds and 9 are refused with OperationAbortedException (400)", async () => {
  const group = await newGroup("aborted-rp-first");
  const results = await Promise.allSettled(
    Array.from({ length: 10 }, () => putPolicy(group)),
  );
  expect(settle(results, logs.putResourcePolicy)).toEqual({
    succeeded: ["1"],
    errors: Array.from({ length: 9 }, () => conflict),
  });
  expect(await revision(group)).toBe("1");
});

test("of 10 concurrent PutResourcePolicy calls with the current expectedRevisionId, one succeeds and 9 are refused with OperationAbortedException (400)", async () => {
  const group = await newGroup("aborted-rp-update");
  await putPolicy(group);
  const results = await Promise.allSettled(
    Array.from({ length: 10 }, () => putPolicy(group, "1")),
  );
  expect(settle(results, logs.putResourcePolicy)).toEqual({
    succeeded: ["2"],
    errors: Array.from({ length: 9 }, () => conflict),
  });
  expect(await revision(group)).toBe("2");
});

test("of 5 concurrent DeleteResourcePolicy calls with the current expectedRevisionId, one succeeds and 4 fail with ResourceNotFoundException", async () => {
  const group = await newGroup("aborted-rp-delete");
  await putPolicy(group);
  const results = await Promise.allSettled(
    Array.from({ length: 5 }, () =>
      logs.deleteResourcePolicy({
        resourceArn: group.logGroupArn,
        expectedRevisionId: "1",
      }),
    ),
  );
  expect(settle(results, logs.deleteResourcePolicy)).toEqual({
    succeeded: [undefined],
    errors: Array.from({ length: 4 }, () => expect.objectContaining(noPolicy)),
  });
  expect(await revision(group)).toBeUndefined();
});

test("PutResourcePolicy and DeleteResourcePolicy succeed while 15 concurrent PutRetentionPolicy calls change the same log group", async () => {
  for (let round = 0; round < 3; round++) {
    const group = await newGroup("aborted-rp-retention");
    const retention = () =>
      days.slice(0, 15).map((retentionInDays) =>
        logs.putRetentionPolicy({
          logGroupName: group.logGroupName,
          retentionInDays,
        }),
      );
    const [put] = await Promise.allSettled([putPolicy(group), ...retention()]);
    expect(put.status).toBe("fulfilled");
    const [remove] = await Promise.allSettled([
      logs.deleteResourcePolicy({
        resourceArn: group.logGroupArn,
        expectedRevisionId: "1",
      }),
      ...retention(),
    ]);
    expect(remove.status).toBe("fulfilled");
    expect(await revision(group)).toBeUndefined();
  }
});
