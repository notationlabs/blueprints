import { afterAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  httpStatus,
  logs,
  missingGroup,
} from "./helpers.ts";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("a deleted log group is gone from DescribeLogGroups at once", async () => {
  const name = groupName("delete");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  const response = await logs.deleteLogGroup({ logGroupName: name });
  expect(httpStatus(response)).toBe(200);
  expect(await read(name)).toBeUndefined();
});

test("deleting a log group that doesn't exist is refused with ResourceNotFoundException", async () => {
  const name = groupName("delete-missing");
  expectError(
    await failure(logs.deleteLogGroup({ logGroupName: name })),
    AwsNotFoundError,
    missingGroup,
  );
});

test("a deleted name can be created again at once, and the new group has none of the old retention or tags", async () => {
  const name = groupName("delete-reuse");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name, tags: { old: "yes" } });
  await logs.putRetentionPolicy({ logGroupName: name, retentionInDays: 7 });
  const old = await read(name);
  expect(old!.retentionInDays).toBe(7);
  await logs.deleteLogGroup({ logGroupName: name });

  await logs.createLogGroup({ logGroupName: name });
  const group = await read(name);
  expect(group).toBeDefined();
  expect(group).not.toHaveProperty("retentionInDays");
  expect(group!.creationTime).toBeGreaterThan(old!.creationTime!);
  expect(group!.logGroupArn).toBe(old!.logGroupArn);
  const { tags } = await logs.listTagsForResource({
    resourceArn: group!.logGroupArn,
  });
  expect(tags).toEqual({});
});
