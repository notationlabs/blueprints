import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DescribeLogGroupsCommand,
  type LogGroup,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const name = groupName("identifiers");
let group: LogGroup;

beforeAll(async () => {
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  group = (await read(name))!;
});
afterAll(async () => {
  await destroy(name);
});

const byIdentifier = (identifier: string) =>
  logs.send(
    new DescribeLogGroupsCommand({ logGroupIdentifiers: [identifier] }),
  );

test("DescribeLogGroups logGroupIdentifiers accepts the name and the logGroupArn", async () => {
  expect((await byIdentifier(name)).logGroups).toEqual([group]);
  expect((await byIdentifier(group.logGroupArn!)).logGroups).toEqual([group]);
});

test("DescribeLogGroups logGroupIdentifiers refuses the arn that ends in :*", async () => {
  expect(await caught(() => byIdentifier(group.arn!))).toEqual({
    name: "InvalidParameterException",
    message:
      "1 validation error detected: Value at 'logGroupIdentifiers' failed to satisfy constraint: Member must satisfy constraint: [Member must have length less than or equal to 2048, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [\\w#+=/:,.@-]*]",
    status: 400,
  });
});

test("DescribeLogGroups refuses logGroupIdentifiers together with logGroupNamePrefix", async () => {
  const error = await caught(() =>
    logs.send(
      new DescribeLogGroupsCommand({
        logGroupIdentifiers: [name],
        logGroupNamePrefix: name,
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message:
      "No other input filter parameter can be provided with LogGroupIdentifiers",
    status: 400,
  });
});
