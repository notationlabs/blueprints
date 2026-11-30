import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteLogGroupCommand,
  ListTagsForResourceCommand,
  PutRetentionPolicyCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("a deleted log group is gone from DescribeLogGroups at once", async () => {
  const name = groupName("delete");
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  const response = await logs.send(
    new DeleteLogGroupCommand({ logGroupName: name }),
  );
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect(await read(name)).toBeUndefined();
});

test("deleting a log group that doesn't exist is refused with ResourceNotFoundException", async () => {
  const name = groupName("delete-missing");
  expect(
    await caught(() =>
      logs.send(new DeleteLogGroupCommand({ logGroupName: name })),
    ),
  ).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});

test("a deleted name can be created again at once, and the new group has none of the old retention or tags", async () => {
  const name = groupName("delete-reuse");
  names.push(name);
  await logs.send(
    new CreateLogGroupCommand({ logGroupName: name, tags: { old: "yes" } }),
  );
  await logs.send(
    new PutRetentionPolicyCommand({ logGroupName: name, retentionInDays: 7 }),
  );
  const old = await read(name);
  expect(old!.retentionInDays).toBe(7);
  await logs.send(new DeleteLogGroupCommand({ logGroupName: name }));

  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  const group = await read(name);
  expect(group).toBeDefined();
  expect(group).not.toHaveProperty("retentionInDays");
  expect(group!.creationTime).toBeGreaterThan(old!.creationTime!);
  expect(group!.logGroupArn).toBe(old!.logGroupArn);
  const { tags } = await logs.send(
    new ListTagsForResourceCommand({ resourceArn: group!.logGroupArn }),
  );
  expect(tags).toEqual({});
});
