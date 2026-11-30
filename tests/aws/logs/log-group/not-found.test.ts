import { expect, test } from "vitest";
import {
  DescribeLogGroupsCommand,
  ListLogGroupsCommand,
  ListTagsForResourceCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { caught, groupName, logs, region } from "./helpers.ts";

test("DescribeLogGroups with logGroupNamePrefix of a missing name returns an empty list", async () => {
  const { logGroups } = await logs.send(
    new DescribeLogGroupsCommand({ logGroupNamePrefix: groupName("not-found") }),
  );
  expect(logGroups).toEqual([]);
});

test("DescribeLogGroups with logGroupIdentifiers of a missing name returns an empty list, not an error", async () => {
  const { logGroups } = await logs.send(
    new DescribeLogGroupsCommand({ logGroupIdentifiers: [groupName("not-found")] }),
  );
  expect(logGroups).toEqual([]);
});

test("ListLogGroups with a pattern that matches nothing returns an empty list", async () => {
  const pattern = `^${groupName("nf")}`;
  const { logGroups } = await logs.send(new ListLogGroupsCommand({ logGroupNamePattern: pattern }));
  expect(logGroups).toEqual([]);
});

test("ListTagsForResource on the ARN of a missing log group is refused with ResourceNotFoundException", async () => {
  const { Account } = await new STSClient({ region }).send(new GetCallerIdentityCommand({}));
  const arn = `arn:aws:logs:${region}:${Account}:log-group:${groupName("not-found")}`;
  expect(await caught(() => logs.send(new ListTagsForResourceCommand({ resourceArn: arn })))).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});
