import { expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { eb, failure, rules, testPattern } from "../helpers.ts";

const rule = rules();

test("in 5 rounds, DescribeRule and ListRules read a rule at once after PutRule creates it, its new Description at once after PutRule changes it, and neither finds it at once after DeleteRule", async () => {
  for (let round = 0; round < 5; round++) {
    const { Name } = await rule("lag");
    expect((await eb.describeRule({ Name })).Name).toBe(Name);
    expect((await eb.listRules({ NamePrefix: Name })).Rules).toHaveLength(1);
    await eb.putRule({
      Name,
      EventPattern: testPattern,
      Description: `round ${round}`,
    });
    expect((await eb.describeRule({ Name })).Description).toBe(
      `round ${round}`,
    );
    expect(
      (await eb.listRules({ NamePrefix: Name })).Rules[0]!.Description,
    ).toBe(`round ${round}`);
    await eb.deleteRule({ Name });
    expect(await failure(eb.describeRule({ Name }))).toBeInstanceOf(
      AwsNotFoundError,
    );
    expect((await eb.listRules({ NamePrefix: Name })).Rules).toEqual([]);
  }
});
