import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { eb, failure, queues, rules, withoutMetadata } from "../helpers.ts";

const rule = rules();
const queue = queues();

test("RemoveTargets removes only that target and answers FailedEntryCount 0 and FailedEntries []; removing it again, or an Id that the rule never had, answers the same and changes nothing", async () => {
  const { Name: Rule } = await rule("tgt-remove");
  const { arn } = await queue("tgt-remove");
  await eb.putTargets({
    Rule,
    Targets: [
      { Id: "a", Arn: arn },
      { Id: "b", Arn: arn },
    ],
  });

  const answer = withoutMetadata(await eb.removeTargets({ Rule, Ids: ["a"] }));
  expect(answer).toEqual({ FailedEntryCount: 0, FailedEntries: [] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "b", Arn: arn },
  ]);

  for (const Id of ["a", "never"]) {
    expect(
      withoutMetadata(await eb.removeTargets({ Rule, Ids: [Id] })),
    ).toEqual({ FailedEntryCount: 0, FailedEntries: [] });
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "b", Arn: arn },
  ]);
});

test("RemoveTargets with the same Id twice is ValidationException 400 'Parameter ids is not valid. Reason: Duplicate target Id '{id}' is provided.', and removes nothing", async () => {
  const { Name: Rule } = await rule("tgt-remove-dup");
  const { arn } = await queue("tgt-remove-dup");
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });

  expectError(
    await failure(eb.removeTargets({ Rule, Ids: ["t", "t"] })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message:
        "Parameter ids is not valid. Reason: Duplicate target Id '{Id}' is provided.",
    },
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn },
  ]);
});
