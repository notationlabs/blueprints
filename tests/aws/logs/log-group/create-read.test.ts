import { afterAll, expect, test } from "vitest";
import { CreateLogGroupCommand } from "@aws-sdk/client-cloudwatch-logs";
import { describe as read, destroy, groupName, logs } from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("a log group created with only a name can be read at once", async () => {
  const name = groupName("create-read");
  names.push(name);
  const before = Date.now();
  const response = await logs.send(
    new CreateLogGroupCommand({ logGroupName: name }),
  );
  expect(response.$metadata.httpStatusCode).toBe(200);
  const group = await read(name);
  expect(group).toBeDefined();
  expect(group!.logGroupName).toBe(name);
  expect(group!.creationTime).toBeGreaterThanOrEqual(before - 60_000);
  expect(group!.storedBytes).toBe(0);
  expect(group!.metricFilterCount).toBe(0);
  expect(group!.logGroupClass).toBe("STANDARD");
  expect(group!.deletionProtectionEnabled).toBe(false);
  expect(group!.bearerTokenAuthenticationEnabled).toBe(false);
  expect(group!.arn).toBe(`${group!.logGroupArn}:*`);
  expect(group!.logGroupArn).toMatch(
    /^arn:aws:logs:[a-z0-9-]+:\d{12}:log-group:/,
  );
  expect(group!.logGroupArn!.endsWith(`:log-group:${name}`)).toBe(true);
  for (const key of [
    "retentionInDays",
    "retentionPolicyName",
    "kmsKeyId",
    "dataProtectionStatus",
    "inheritedProperties",
  ]) {
    expect(group).not.toHaveProperty(key);
  }
});
