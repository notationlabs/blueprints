import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { eb, failure, queues, rules, withoutMetadata } from "../helpers.ts";

const rule = rules();
const queue = queues();

// The aws/eventbridge/target entry of a value that a call refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

test("a rule without targets lists Targets [] without a NextToken", async () => {
  const { Name: Rule } = await rule("tgt-list-empty");
  expect(withoutMetadata(await eb.listTargetsByRule({ Rule }))).toEqual({
    Targets: [],
  });
});

test("Limit 1 pages through 3 targets one at a time with a NextToken, and the last page has no NextToken; the pages together give each target once, in the order of their Ids", async () => {
  const { Name: Rule } = await rule("tgt-list-pages");
  const { arn } = await queue("tgt-list-pages");
  await eb.putTargets({
    Rule,
    Targets: ["c", "a", "b"].map((Id) => ({ Id, Arn: arn })),
  });

  const pages: Array<{ ids: string[]; next: boolean }> = [];
  let NextToken: string | undefined;
  do {
    const page = await eb.listTargetsByRule({ Rule, Limit: 1, NextToken });
    pages.push({
      ids: page.Targets.map((target) => target.Id),
      next: page.NextToken !== undefined,
    });
    NextToken = page.NextToken;
  } while (NextToken);
  expect(pages).toEqual([
    { ids: ["a"], next: true },
    { ids: ["b"], next: true },
    { ids: ["c"], next: false },
  ]);
});

test("ListTargetsByRule refuses a Limit of 0 or 101 for the range 1 to 100, and a NextToken that it didn't give with 'Parameter NextToken is not valid.', each with ValidationException 400", async () => {
  const { Name: Rule } = await rule("tgt-list-bad");
  expectError(
    await failure(eb.listTargetsByRule({ Rule, Limit: 0 })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '0' at 'limit' failed to satisfy constraint: Member must have value greater than or equal to 1",
    ),
  );
  expectError(
    await failure(eb.listTargetsByRule({ Rule, Limit: 101 })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '101' at 'limit' failed to satisfy constraint: Member must have value less than or equal to 100",
    ),
  );
  expectError(
    await failure(eb.listTargetsByRule({ Rule, NextToken: "garbage" })),
    AwsInvalidInputError,
    invalid("Parameter NextToken is not valid."),
  );
});
