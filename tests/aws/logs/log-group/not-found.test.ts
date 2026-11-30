import { expect, test } from "vitest";
import {
  DescribeLogGroupsCommand,
  ListLogGroupsCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import { groupName, logs } from "./helpers.ts";

test("DescribeLogGroups with logGroupNamePrefix of a missing name returns an empty list", async () => {
  const { logGroups } = await logs.send(
    new DescribeLogGroupsCommand({
      logGroupNamePrefix: groupName("not-found"),
    }),
  );
  expect(logGroups).toEqual([]);
});

test("DescribeLogGroups with logGroupIdentifiers of a missing name returns an empty list, not an error", async () => {
  const { logGroups } = await logs.send(
    new DescribeLogGroupsCommand({
      logGroupIdentifiers: [groupName("not-found")],
    }),
  );
  expect(logGroups).toEqual([]);
});

test("ListLogGroups with a pattern that matches nothing returns an empty list", async () => {
  const pattern = `^${groupName("nf")}`;
  const { logGroups } = await logs.send(
    new ListLogGroupsCommand({ logGroupNamePattern: pattern }),
  );
  expect(logGroups).toEqual([]);
});
