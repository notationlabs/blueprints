import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteLogGroupCommand,
  PutLogGroupDeletionProtectionCommand,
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

const protect = (
  logGroupIdentifier: string,
  deletionProtectionEnabled: boolean,
) =>
  logs.send(
    new PutLogGroupDeletionProtectionCommand({
      logGroupIdentifier,
      deletionProtectionEnabled,
    }),
  );

test("a protected log group refuses DeleteLogGroup, and deletes once protection is turned off", async () => {
  const name = groupName("protection");
  names.push(name);
  await logs.send(
    new CreateLogGroupCommand({
      logGroupName: name,
      deletionProtectionEnabled: true,
    }),
  );
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);

  expect(
    await caught(() =>
      logs.send(new DeleteLogGroupCommand({ logGroupName: name })),
    ),
  ).toEqual({
    name: "InvalidParameterException",
    message:
      "LogGroup has delete protection enabled. Disable delete protection before attempting to delete the resource.",
    status: 400,
  });
  expect(await read(name)).toBeDefined();

  await protect(name, false);
  await logs.send(new DeleteLogGroupCommand({ logGroupName: name }));
  expect(await read(name)).toBeUndefined();
});

test("PutLogGroupDeletionProtection accepts the name and the logGroupArn, and the change shows in DescribeLogGroups at once", async () => {
  const name = groupName("protection-id");
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  const { logGroupArn } = (await read(name))!;

  await protect(name, true);
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);
  await protect(logGroupArn!, false);
  expect((await read(name))!.deletionProtectionEnabled).toBe(false);
  await protect(logGroupArn!, true);
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);
});

test("PutLogGroupDeletionProtection refuses the arn that ends in :*", async () => {
  const name = groupName("protection-arn");
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name }));
  const { arn } = (await read(name))!;
  expect(await caught(() => protect(arn!, true))).toEqual({
    name: "InvalidParameterException",
    message:
      "1 validation error detected: Value at 'logGroupIdentifier' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\w#+=/:,.@-]*",
    status: 400,
  });
});

test("PutLogGroupDeletionProtection on a missing log group is refused with ResourceNotFoundException", async () => {
  expect(
    await caught(() => protect(groupName("protection-missing"), false)),
  ).toEqual({
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  });
});
