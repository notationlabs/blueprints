import { afterAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  invalidParameter,
  logs,
  missingGroup,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

const protect = (
  logGroupIdentifier: string,
  deletionProtectionEnabled: boolean,
) =>
  logs.putLogGroupDeletionProtection({
    logGroupIdentifier,
    deletionProtectionEnabled,
  });

test("a protected log group refuses DeleteLogGroup, and deletes once protection is turned off", async () => {
  const name = groupName("protection");
  names.push(name);
  await logs.createLogGroup({
    logGroupName: name,
    deletionProtectionEnabled: true,
  });
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);

  expectError(
    await failure(logs.deleteLogGroup({ logGroupName: name })),
    AwsPreconditionError,
    {
      kind: "refused",
      code: "InvalidParameterException",
      status: 400,
      message:
        "LogGroup has delete protection enabled. Disable delete protection before attempting to delete the resource.",
    },
  );
  expect(await read(name)).toBeDefined();

  await protect(name, false);
  await logs.deleteLogGroup({ logGroupName: name });
  expect(await read(name)).toBeUndefined();
});

test("PutLogGroupDeletionProtection accepts the name and the logGroupArn, and the change shows in DescribeLogGroups at once", async () => {
  const name = groupName("protection-id");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  const { logGroupArn } = (await read(name))!;

  await protect(name, true);
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);
  await protect(logGroupArn, false);
  expect((await read(name))!.deletionProtectionEnabled).toBe(false);
  await protect(logGroupArn, true);
  expect((await read(name))!.deletionProtectionEnabled).toBe(true);
});

test("PutLogGroupDeletionProtection refuses the arn that ends in :*", async () => {
  const name = groupName("protection-arn");
  names.push(name);
  await logs.createLogGroup({ logGroupName: name });
  const { arn } = (await read(name))!;
  const error = await failure(protect(arn, true));
  expectError(error, AwsInvalidInputError, invalidParameter);
  // The entry has no message, so this checks the one that the service sent.
  expect(error.message).toBe(
    "1 validation error detected: Value at 'logGroupIdentifier' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\w#+=/:,.@-]*",
  );
});

test("PutLogGroupDeletionProtection on a missing log group is refused with ResourceNotFoundException", async () => {
  expectError(
    await failure(protect(groupName("protection-missing"), false)),
    AwsNotFoundError,
    missingGroup,
  );
});
