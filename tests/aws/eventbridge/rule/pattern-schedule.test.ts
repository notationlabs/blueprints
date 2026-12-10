import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  buses,
  eb,
  failure,
  name,
  region,
  rules,
  ruleValidation,
  testPattern,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();
const rule = rules();

const neither = {
  ...ruleValidation,
  message: "Parameter(s) EventPattern or ScheduleExpression must be specified.",
};

// The names of the rules that DescribeRule and ListRules don't find.
async function absent(Name: string, EventBusName?: string) {
  const { Rules } = await eb.listRules({ NamePrefix: Name, EventBusName });
  expect(Rules).toEqual([]);
}

test("PutRule without EventPattern and ScheduleExpression, or with an empty EventPattern, is ValidationException 400 'Parameter(s) EventPattern or ScheduleExpression must be specified.', for a new rule, which isn't created, and for an existing rule, which is unchanged", async () => {
  const Name = name("neither");
  rule.track(Name);
  for (const input of [{}, { EventPattern: "" }]) {
    expectError(
      await failure(eb.putRule({ Name, Description: "new", ...input })),
      AwsInvalidInputError,
      neither,
    );
  }
  await absent(Name);
  const { Name: existing } = await rule("neither-existing", {
    Description: "before",
  });
  const before = withoutMetadata(await eb.describeRule({ Name: existing }));
  expectError(
    await failure(eb.putRule({ Name: existing, Description: "after" })),
    AwsInvalidInputError,
    neither,
  );
  expect(withoutMetadata(await eb.describeRule({ Name: existing }))).toEqual(
    before,
  );
});

test("DescribeRule and ListRules return the EventPattern as it was sent, with its whitespace and the order of its keys and values", async () => {
  const pattern =
    '{ "source" : [ "bp.test" ],\n  "detail-type": ["b", "a"],\n\t"account": ["1"] }';
  const { Name } = await rule("verbatim", { EventPattern: pattern });
  expect((await eb.describeRule({ Name })).EventPattern).toBe(pattern);
  const { Rules } = await eb.listRules({ NamePrefix: Name });
  expect(Rules.map((r) => r.EventPattern)).toEqual([pattern]);
});

test("PutRule with an EventPattern that isn't JSON, or isn't a valid pattern, is InvalidEventPatternException 400 'Event pattern is not valid. Reason: {reason}', and creates no rule", async () => {
  for (const [EventPattern, reason] of [
    ["{not json", "Unexpected character ('n' (code 110))"],
    [
      JSON.stringify({ source: "bp.test" }),
      '"source" must be an object or an array',
    ],
  ] as const) {
    const Name = name("bad-pattern");
    rule.track(Name);
    const error = await failure(eb.putRule({ Name, EventPattern }));
    expectError(error, AwsInvalidInputError, {
      kind: "invalid input",
      code: "InvalidEventPatternException",
      status: 400,
      message: "Event pattern is not valid. Reason: {reason}",
    });
    expect(error.message).toContain(reason);
    await absent(Name);
  }
});

test("PutRule accepts an EventPattern of 2,048 characters, the account's quota, refuses one of 2,049 with InvalidEventPatternException 400 'Parameter EventPattern for rule {name} exceeds limit of 2048.', and one of 4,097 with ValidationException 400 of the length, and creates no rule", async () => {
  const sized = (length: number) => {
    const pattern = JSON.stringify({ source: [""] });
    return JSON.stringify({ source: ["a".repeat(length - pattern.length)] });
  };
  const { Name } = await rule("pattern-2048", { EventPattern: sized(2048) });
  expect((await eb.describeRule({ Name })).EventPattern).toHaveLength(2048);
  const overQuota = name("pattern-2049");
  rule.track(overQuota);
  expectError(
    await failure(eb.putRule({ Name: overQuota, EventPattern: sized(2049) })),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "InvalidEventPatternException",
      status: 400,
      message: `Parameter EventPattern for rule ${overQuota} exceeds limit of 2048.`,
    },
  );
  await absent(overQuota);
  const tooLong = name("pattern-4097");
  rule.track(tooLong);
  expectError(
    await failure(eb.putRule({ Name: tooLong, EventPattern: sized(4097) })),
    AwsInvalidInputError,
    {
      ...ruleValidation,
      message:
        "1 validation error detected: Value '{value}' at 'eventPattern' failed to satisfy constraint: Member must have length less than or equal to 4096",
    },
  );
  await absent(tooLong);
});

test("PutRule with a ScheduleExpression that isn't a rate or cron expression is ValidationException 400 'Parameter ScheduleExpression is not valid.', and creates no rule", async () => {
  for (const ScheduleExpression of ["rate(1 minutes)", "every day"]) {
    const Name = name("bad-schedule");
    rule.track(Name);
    expectError(
      await failure(eb.putRule({ Name, ScheduleExpression })),
      AwsInvalidInputError,
      {
        ...ruleValidation,
        message: "Parameter ScheduleExpression is not valid.",
      },
    );
    await absent(Name);
  }
});

test("PutRule with a ScheduleExpression on a custom bus, by its name or its ARN, is ValidationException 400 'ScheduleExpression is supported only on the default event bus.', also with an EventPattern, and creates no rule; on the default bus named `default` or by its ARN it is accepted", async () => {
  const { Name: EventBusName } = await bus("schedule");
  const busArn = `arn:aws:events:${region}:${await accountId()}:event-bus/${EventBusName}`;
  for (const [bus, pattern] of [
    [EventBusName, {}],
    [busArn, {}],
    [EventBusName, { EventPattern: testPattern }],
  ] as const) {
    const Name = name("schedule-custom");
    expectError(
      await failure(
        eb.putRule({
          Name,
          EventBusName: bus,
          ScheduleExpression: "rate(5 minutes)",
          ...pattern,
        }),
      ),
      AwsInvalidInputError,
      {
        ...ruleValidation,
        message:
          "ScheduleExpression is supported only on the default event bus.",
      },
    );
    await absent(Name, EventBusName);
  }
  const defaultArn = `arn:aws:events:${region}:${await accountId()}:event-bus/default`;
  for (const bus of ["default", defaultArn]) {
    const { Name } = await rule("schedule-default", {
      EventBusName: bus,
      ScheduleExpression: "rate(5 minutes)",
    });
    expect((await eb.describeRule({ Name })).ScheduleExpression).toBe(
      "rate(5 minutes)",
    );
  }
});
