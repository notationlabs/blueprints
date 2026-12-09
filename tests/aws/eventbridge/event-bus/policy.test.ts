import { expect, test } from "vitest";
import { accountId, buses, eb, sdk } from "../helpers.ts";

const bus = buses();

test("a bus has no Policy until PutPermission gives it one; then DescribeEventBus and ListEventBuses return the policy as a JSON string, and LastModifiedTime changes", async () => {
  const { Name, EventBusArn } = await bus("policy");
  const before = await eb.describeEventBus({ Name });
  expect(before.Policy).toBeUndefined();
  const account = await accountId();
  // PutPermission is in no blueprint; the SDK changes the test's own bus.
  await sdk.putPermission({
    EventBusName: Name,
    Action: "events:PutEvents",
    Principal: account,
    StatementId: "bp-test",
  });
  const policy = {
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "bp-test",
        Effect: "Allow",
        Principal: { AWS: `arn:aws:iam::${account}:root` },
        Action: "events:PutEvents",
        Resource: EventBusArn,
      },
    ],
  };
  const after = await eb.describeEventBus({ Name });
  expect(JSON.parse(after.Policy!)).toEqual(policy);
  expect(after.LastModifiedTime).not.toEqual(before.LastModifiedTime);
  const { EventBuses } = await eb.listEventBuses({ NamePrefix: Name });
  expect(JSON.parse(EventBuses![0]!.Policy!)).toEqual(policy);
});
