import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  invalidParameter,
  logs,
  type LogGroup,
} from "./helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const name = groupName("identifiers");
let group: LogGroup;

beforeAll(async () => {
  await logs.createLogGroup({ logGroupName: name });
  group = (await read(name))!;
});
afterAll(async () => {
  await destroy(name);
});

const byIdentifier = (identifier: string) =>
  logs.describeLogGroups({ logGroupIdentifiers: [identifier] });

// The call's only InvalidParameterException entry has no message, so these
// also check the message that the service sent.
async function refused(promise: Promise<unknown>, message: string) {
  const error = await failure(promise);
  expectError(error, AwsInvalidInputError, invalidParameter);
  expect(error.message).toBe(message);
}

test("DescribeLogGroups logGroupIdentifiers accepts the name and the logGroupArn", async () => {
  expect((await byIdentifier(name)).logGroups).toEqual([group]);
  expect((await byIdentifier(group.logGroupArn)).logGroups).toEqual([group]);
});

test("DescribeLogGroups logGroupIdentifiers refuses the arn that ends in :*", async () => {
  await refused(
    byIdentifier(group.arn),
    "1 validation error detected: Value at 'logGroupIdentifiers' failed to satisfy constraint: Member must satisfy constraint: [Member must have length less than or equal to 2048, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [\\w#+=/:,.@-]*]",
  );
});

test("DescribeLogGroups refuses logGroupIdentifiers together with logGroupNamePrefix", async () => {
  await refused(
    logs.describeLogGroups({
      logGroupIdentifiers: [name],
      logGroupNamePrefix: name,
    }),
    "No other input filter parameter can be provided with LogGroupIdentifiers",
  );
});

// The pattern search shows a new log group a few seconds after the create.
test("DescribeLogGroups with logGroupNamePattern returns only arn, creationTime, logGroupArn, logGroupClass, logGroupName and metricFilterCount", async () => {
  let logGroups: LogGroup[] | undefined;
  for (let attempt = 0; attempt < 30; attempt++) {
    ({ logGroups } = await logs.describeLogGroups({
      logGroupNamePattern: name,
    }));
    if (logGroups?.length) break;
    await sleep(1000);
  }
  expect(logGroups).toEqual([
    {
      arn: group.arn,
      creationTime: group.creationTime,
      logGroupArn: group.logGroupArn,
      logGroupClass: "STANDARD",
      logGroupName: name,
      metricFilterCount: 0,
    },
  ]);
});

test("DescribeLogGroups refuses logGroupNamePattern together with logGroupNamePrefix", async () => {
  await refused(
    logs.describeLogGroups({
      logGroupNamePattern: name,
      logGroupNamePrefix: name,
    }),
    "LogGroup name prefix and LogGroup name pattern are mutually exclusive parameters.",
  );
});
