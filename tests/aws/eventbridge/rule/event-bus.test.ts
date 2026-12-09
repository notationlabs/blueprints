import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  buses,
  eb,
  failure,
  name,
  region,
  ruleNotFound,
  rules,
  testPattern,
} from "../helpers.ts";

const bus = buses();
const rule = rules();

test("every call of the rule accepts the bus's ARN in EventBusName as well as its name, and DescribeRule and ListRules read EventBusName as the bus's name", async () => {
  const { Name: busName } = await bus("arn");
  const busArn = `arn:aws:events:${region}:${await accountId()}:event-bus/${busName}`;
  const { Name, RuleArn } = await rule("arn", { EventBusName: busArn });
  rule.track(Name, busName);
  // PutRule with the name changes the rule that PutRule with the ARN made.
  const again = await eb.putRule({
    Name,
    EventBusName: busName,
    EventPattern: testPattern,
    Description: "by name",
  });
  expect(again.RuleArn).toBe(RuleArn);
  const read = await eb.describeRule({ Name, EventBusName: busArn });
  expect(read.EventBusName).toBe(busName);
  expect(read.Description).toBe("by name");
  const { Rules } = await eb.listRules({ EventBusName: busArn });
  expect(Rules.map((r) => [r.Name, r.EventBusName])).toEqual([[Name, busName]]);
  await eb.disableRule({ Name, EventBusName: busArn });
  expect((await eb.describeRule({ Name, EventBusName: busName })).State).toBe(
    "DISABLED",
  );
  await eb.enableRule({ Name, EventBusName: busArn });
  expect((await eb.describeRule({ Name, EventBusName: busName })).State).toBe(
    "ENABLED",
  );
  await eb.deleteRule({ Name, EventBusName: busArn });
  expect((await eb.listRules({ EventBusName: busName })).Rules).toEqual([]);
});

test("a rule on the default bus and a rule of the same name on a custom bus are two rules, with their own ARNs, and deleting one leaves the other", async () => {
  const { Name: EventBusName } = await bus("identity");
  const { Name, RuleArn: onDefault } = await rule("identity", {
    Description: "default",
  });
  const { RuleArn: onCustom } = await rule("identity", {
    Name,
    EventBusName,
    Description: "custom",
  });
  expect(onCustom).not.toBe(onDefault);
  expect((await eb.describeRule({ Name })).Description).toBe("default");
  expect((await eb.describeRule({ Name, EventBusName })).Description).toBe(
    "custom",
  );
  await eb.deleteRule({ Name, EventBusName });
  expect((await eb.describeRule({ Name })).Arn).toBe(onDefault);
});

test("PutRule with a bus that doesn't exist is ResourceNotFoundException 400 'Event bus {bus} does not exist.'", async () => {
  const missing = name("no-bus");
  expectError(
    await failure(
      eb.putRule({
        Name: name("no-bus-rule"),
        EventBusName: missing,
        EventPattern: testPattern,
      }),
    ),
    AwsInvalidInputError,
    {
      ...ruleNotFound,
      kind: "invalid input",
      message: `Event bus ${missing} does not exist.`,
    },
  );
});

test("DescribeRule, EnableRule, DisableRule, DeleteRule and ListRules with a bus that doesn't exist are ResourceNotFoundException 400 'Event bus {bus} does not exist.'", async () => {
  const missing = name("no-bus");
  const Name = name("no-bus-rule");
  const missingBus = {
    ...ruleNotFound,
    message: `Event bus ${missing} does not exist.`,
  };
  const input = { Name, EventBusName: missing };
  for (const call of [
    () => eb.describeRule(input),
    () => eb.enableRule(input),
    () => eb.disableRule(input),
    () => eb.deleteRule(input),
    () => eb.listRules({ EventBusName: missing }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, missingBus);
  }
});
