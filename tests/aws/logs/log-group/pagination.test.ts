import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DescribeLogGroupsCommand,
  ListLogGroupsCommand,
  type LogGroup,
  type LogGroupSummary,
} from "@aws-sdk/client-cloudwatch-logs";
import { destroy, groupName, logs } from "./helpers.ts";

const base = groupName("page");
// Created out of order to show that results come back sorted by name.
const names = [`${base}/c`, `${base}/a`, `${base}/b`];
const sorted = [...names].sort();

beforeAll(async () => {
  for (const name of names)
    await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
});
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("DescribeLogGroups with limit 1 returns one group per page, follows nextToken to the end, and sorts by name", async () => {
  const pages: LogGroup[][] = [];
  let nextToken: string | undefined;
  do {
    const response = await logs.send(
      new DescribeLogGroupsCommand({
        logGroupNamePrefix: `${base}/`,
        limit: 1,
        nextToken,
      }),
    );
    pages.push(response.logGroups!);
    nextToken = response.nextToken;
  } while (nextToken);
  expect(pages.map((page) => page.length)).toEqual([1, 1, 1]);
  expect(pages.flat().map((group) => group.logGroupName)).toEqual(sorted);
});

test("ListLogGroups with a ^prefix pattern and limit 1 returns one summary per page, then an empty last page, and sorts by name", async () => {
  const pattern = `^${base}/`;
  expect(pattern.length).toBeLessThanOrEqual(24);
  // ListLogGroups shows new log groups a second or two after they are created.
  for (let attempt = 0; ; attempt++) {
    const { logGroups } = await logs.send(
      new ListLogGroupsCommand({ logGroupNamePattern: pattern }),
    );
    if (logGroups!.length === names.length) break;
    if (attempt === 30)
      throw new Error(
        "ListLogGroups did not show the log groups within 30 seconds",
      );
    await sleep(1000);
  }
  const pages: LogGroupSummary[][] = [];
  let nextToken: string | undefined;
  do {
    const response = await logs.send(
      new ListLogGroupsCommand({
        logGroupNamePattern: pattern,
        limit: 1,
        nextToken,
      }),
    );
    pages.push(response.logGroups!);
    nextToken = response.nextToken;
  } while (nextToken);
  expect(pages.map((page) => page.length)).toEqual([1, 1, 1, 0]);
  const groups = pages.flat();
  expect(groups.map((group) => group.logGroupName)).toEqual(sorted);
  for (const group of groups) {
    expect(Object.keys(group).sort()).toEqual([
      "logGroupArn",
      "logGroupClass",
      "logGroupName",
    ]);
    expect(
      group.logGroupArn!.endsWith(`:log-group:${group.logGroupName}`),
    ).toBe(true);
    expect(group.logGroupClass).toBe("STANDARD");
  }
});
