import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  buses,
  eb,
  failure,
  name,
  ruleNotFound,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();

test("DescribeRule, EnableRule and DisableRule of a rule that doesn't exist are ResourceNotFoundException 400 'Rule {name} does not exist on EventBus {bus}.', with `default` for the default bus, and ListRules with its name as NamePrefix answers Rules []", async () => {
  const { Name: EventBusName } = await bus("not-found");
  const Name = name("missing");
  for (const [where, busName] of [
    [{}, "default"],
    [{ EventBusName }, EventBusName],
  ] as const) {
    const missing = {
      ...ruleNotFound,
      message: `Rule ${Name} does not exist on EventBus ${busName}.`,
    };
    for (const call of [
      () => eb.describeRule({ Name, ...where }),
      () => eb.enableRule({ Name, ...where }),
      () => eb.disableRule({ Name, ...where }),
    ]) {
      expectError(await failure(call()), AwsNotFoundError, missing);
    }
    expect(
      withoutMetadata(await eb.listRules({ NamePrefix: Name, ...where })),
    ).toEqual({ Rules: [] });
  }
});
