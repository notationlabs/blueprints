import { expect, test } from "vitest";
import {
  accountId,
  buses,
  eb,
  region,
  rules,
  testPattern,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();
const rule = rules();

test("PutRule of a new rule on the default bus answers only its RuleArn, arn:aws:events:{region}:{account}:rule/{name}; DescribeRule reads it at once with Name, Arn, EventPattern, State ENABLED, EventBusName default and CreatedBy the account, and without ManagedBy, Description, RoleArn and ScheduleExpression", async () => {
  const account = await accountId();
  const { Name, ...answer } = await rule("create");
  const arn = `arn:aws:events:${region}:${account}:rule/${Name}`;
  expect(withoutMetadata(answer)).toEqual({ RuleArn: arn });
  expect(withoutMetadata(await eb.describeRule({ Name }))).toEqual({
    Name,
    Arn: arn,
    EventPattern: testPattern,
    State: "ENABLED",
    EventBusName: "default",
    CreatedBy: account,
  });
});

test("PutRule of a new rule on a custom bus answers the RuleArn arn:aws:events:{region}:{account}:rule/{bus}/{name}; DescribeRule and ListRules with the bus's name read it with EventBusName the bus's name, and ListRules without CreatedBy", async () => {
  const account = await accountId();
  const { Name: EventBusName } = await bus("create");
  const { Name, ...answer } = await rule("create", { EventBusName });
  const arn = `arn:aws:events:${region}:${account}:rule/${EventBusName}/${Name}`;
  expect(withoutMetadata(answer)).toEqual({ RuleArn: arn });
  const expected = {
    Name,
    Arn: arn,
    EventPattern: testPattern,
    State: "ENABLED",
    EventBusName,
  };
  expect(
    withoutMetadata(await eb.describeRule({ Name, EventBusName })),
  ).toEqual({ ...expected, CreatedBy: account });
  expect(
    withoutMetadata(await eb.listRules({ EventBusName, NamePrefix: Name })),
  ).toEqual({ Rules: [expected] });
});
