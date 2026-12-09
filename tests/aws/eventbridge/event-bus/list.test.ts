import { describe, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name } from "../helpers.ts";
import { invalid } from "./entries.ts";

const bus = buses();

describe("aws/eventbridge/event-bus list", () => {
  test("ListEventBuses with NamePrefix and Limit 2 answers the buses whose names begin with the prefix in pages of 2, with a NextToken on each page but the last", async () => {
    const prefix = name("page");
    for (const i of [1, 2, 3]) await bus("page", { Name: `${prefix}-${i}` });
    // Another bus, whose name doesn't begin with the prefix.
    await bus("page-other");
    const first = await eb.listEventBuses({ NamePrefix: prefix, Limit: 2 });
    expect(first.EventBuses!.map((b) => b.Name)).toEqual([
      `${prefix}-1`,
      `${prefix}-2`,
    ]);
    expect(first.NextToken).toEqual(expect.any(String));
    const second = await eb.listEventBuses({
      NamePrefix: prefix,
      Limit: 2,
      NextToken: first.NextToken,
    });
    expect(second.EventBuses!.map((b) => b.Name)).toEqual([`${prefix}-3`]);
    expect(second.NextToken).toBeUndefined();
  });

  test("ListEventBuses lists the account's default bus", async () => {
    const names: string[] = [];
    let NextToken: string | undefined;
    do {
      const page = await eb.listEventBuses({ NextToken });
      names.push(...page.EventBuses!.map((b) => b.Name!));
      NextToken = page.NextToken;
    } while (NextToken);
    expect(names).toContain("default");
  });

  test("ListEventBuses refuses Limit 0 and 101 with a ValidationException of the range, and a NextToken that it didn't give with ValidationException 'Parameter NextToken is not valid.'", async () => {
    for (const [Limit, bound] of [
      [0, "greater than or equal to 1"],
      [101, "less than or equal to 100"],
    ] as const) {
      const error = await failure(eb.listEventBuses({ Limit }));
      expectError(error, AwsInvalidInputError, {
        ...invalid,
        message: `1 validation error detected: Value '${Limit}' at 'limit' failed to satisfy constraint: Member must have value ${bound}`,
      });
    }
    const error = await failure(eb.listEventBuses({ NextToken: "garbage" }));
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message: "Parameter NextToken is not valid.",
    });
  });
});
