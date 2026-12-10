import { expect, test } from "vitest";
import { buses, eb, rules, testPattern, withoutMetadata } from "../helpers.ts";

const bus = buses();
const rule = rules();

const otherPattern = JSON.stringify({ source: ["bp.other"] });

test("PutRule of an existing rule with the same input succeeds with the same RuleArn and leaves the rule as it was", async () => {
  const input = {
    EventPattern: testPattern,
    State: "DISABLED",
    Description: "same",
  } as const;
  const { Name, RuleArn } = await rule("same", input);
  const before = withoutMetadata(await eb.describeRule({ Name }));
  const again = await eb.putRule({ Name, ...input });
  expect(again.RuleArn).toBe(RuleArn);
  expect(withoutMetadata(await eb.describeRule({ Name }))).toEqual(before);
});

test("PutRule of an existing rule with other values changes EventPattern, State and Description at once, with the same RuleArn, on the default bus and on a custom bus", async () => {
  const { Name: EventBusName } = await bus("update");
  for (const where of [{}, { EventBusName }]) {
    const { Name, RuleArn } = await rule("change", {
      ...where,
      EventPattern: testPattern,
      Description: "before",
    });
    const again = await eb.putRule({
      Name,
      ...where,
      EventPattern: otherPattern,
      State: "DISABLED",
      Description: "after",
    });
    expect(again.RuleArn).toBe(RuleArn);
    const read = await eb.describeRule({ Name, ...where });
    expect(read.EventPattern).toBe(otherPattern);
    expect(read.State).toBe("DISABLED");
    expect(read.Description).toBe("after");
  }
});

test("PutRule of an existing rule removes the Description and the EventPattern that the request leaves out, and sets State back to ENABLED when the request leaves it out", async () => {
  const { Name } = await rule("omit", {
    EventPattern: testPattern,
    ScheduleExpression: "rate(5 minutes)",
    State: "DISABLED",
    Description: "kept?",
  });
  expect(withoutMetadata(await eb.describeRule({ Name }))).toMatchObject({
    EventPattern: testPattern,
    ScheduleExpression: "rate(5 minutes)",
    State: "DISABLED",
    Description: "kept?",
  });
  await eb.putRule({ Name, ScheduleExpression: "rate(5 minutes)" });
  const read = withoutMetadata(await eb.describeRule({ Name }));
  expect(read.ScheduleExpression).toBe("rate(5 minutes)");
  expect(read.State).toBe("ENABLED");
  expect("Description" in read).toBe(false);
  expect("EventPattern" in read).toBe(false);
});

test("PutRule of an existing rule with an EventPattern and without a ScheduleExpression removes the rule's ScheduleExpression", async () => {
  const { Name } = await rule("omit-schedule", {
    ScheduleExpression: "rate(5 minutes)",
  });
  await eb.putRule({ Name, EventPattern: testPattern });
  const read = withoutMetadata(await eb.describeRule({ Name }));
  expect(read.EventPattern).toBe(testPattern);
  expect("ScheduleExpression" in read).toBe(false);
});
