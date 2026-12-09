import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  buses,
  eb,
  failure,
  name,
  rules,
  ruleValidation,
  testPattern,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();
const rule = rules();

test("DisableRule sets State DISABLED and EnableRule sets State ENABLED, each answering nothing and read at once, on the default bus and on a custom bus; each succeeds again when the rule already has that State", async () => {
  const { Name: EventBusName } = await bus("state");
  for (const where of [{}, { EventBusName }]) {
    const { Name } = await rule("state", where);
    const state = async () => (await eb.describeRule({ Name, ...where })).State;
    expect(withoutMetadata(await eb.disableRule({ Name, ...where }))).toEqual(
      {},
    );
    expect(await state()).toBe("DISABLED");
    await eb.disableRule({ Name, ...where });
    expect(await state()).toBe("DISABLED");
    expect(withoutMetadata(await eb.enableRule({ Name, ...where }))).toEqual(
      {},
    );
    expect(await state()).toBe("ENABLED");
    await eb.enableRule({ Name, ...where });
    expect(await state()).toBe("ENABLED");
  }
});

test("PutRule accepts State ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS on the default bus and on a custom bus, and DescribeRule reads it; EnableRule of such a rule sets State ENABLED", async () => {
  const { Name: EventBusName } = await bus("cloudtrail");
  for (const where of [{}, { EventBusName }]) {
    const { Name } = await rule("cloudtrail", {
      ...where,
      State: "ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS",
    });
    expect((await eb.describeRule({ Name, ...where })).State).toBe(
      "ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS",
    );
    await eb.enableRule({ Name, ...where });
    expect((await eb.describeRule({ Name, ...where })).State).toBe("ENABLED");
  }
});

test("PutRule with a State that isn't one of the values is ValidationException 400 '1 validation error detected: Value '{value}' at 'state' failed to satisfy constraint: Member must satisfy enum value set: [...]'", async () => {
  const Name = name("state-bad");
  rule.track(Name);
  expectError(
    await failure(
      eb.putRule({ Name, EventPattern: testPattern, State: "PAUSED" as never }),
    ),
    AwsInvalidInputError,
    {
      ...ruleValidation,
      message:
        "1 validation error detected: Value 'PAUSED' at 'state' failed to satisfy constraint: Member must satisfy enum value set: [ENABLED_WITH_ALL_CLOUDTRAIL_MANAGEMENT_EVENTS, ENABLED, DISABLED]",
    },
  );
});
