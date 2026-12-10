import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name, rules, ruleValidation } from "../helpers.ts";

const bus = buses();
const rule = rules();

test("ListRules with Limit 1 pages through the 3 rules whose names begin with NamePrefix one at a time, in the order of their names, with a NextToken on each page but the last; the pages give each rule once and no other rule, on the default bus and on a custom bus", async () => {
  const { Name: EventBusName } = await bus("list");
  for (const where of [{}, { EventBusName }]) {
    const prefix = name("list");
    const names = [];
    for (const suffix of ["c", "a", "b"]) {
      names.push(
        (await rule("list", { ...where, Name: `${prefix}-${suffix}` })).Name,
      );
    }
    // A rule whose name doesn't begin with the prefix.
    await rule("list-other", where);
    const listed: string[] = [];
    let NextToken: string | undefined;
    let pages = 0;
    do {
      const page = await eb.listRules({
        ...where,
        NamePrefix: prefix,
        Limit: 1,
        NextToken,
      });
      pages++;
      expect(page.Rules.length).toBeLessThanOrEqual(1);
      listed.push(...page.Rules.map((r) => r.Name));
      NextToken = page.NextToken;
      if (listed.length < 3) expect(NextToken).toBeDefined();
    } while (NextToken);
    expect(listed).toEqual([...names].sort());
    expect(pages).toBeLessThanOrEqual(4);
  }
});

test("ListRules refuses a Limit of 0 or 101 with ValidationException 400 of the range", async () => {
  for (const [Limit, bound] of [
    [0, "greater than or equal to 1"],
    [101, "less than or equal to 100"],
  ] as const) {
    expectError(await failure(eb.listRules({ Limit })), AwsInvalidInputError, {
      ...ruleValidation,
      message: `1 validation error detected: Value '${Limit}' at 'limit' failed to satisfy constraint: Member must have value ${bound}`,
    });
  }
});
