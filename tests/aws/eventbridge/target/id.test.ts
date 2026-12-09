import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { eb, failure, queues, rules } from "../helpers.ts";

const rule = rules();
const queue = queues();

// The aws/eventbridge/target entry of a value that a call refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

test("an Id of 64 characters of A-Z, a-z, 0-9, . - and _ is accepted; an Id of 65 characters is ValidationException 400 for the length, and one with a space for the pattern", async () => {
  const { Name: Rule } = await rule("tgt-id");
  const { arn } = await queue("tgt-id");
  const Id = "aZ0.-_" + "a".repeat(58);
  await eb.putTargets({ Rule, Targets: [{ Id, Arn: arn }] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id, Arn: arn },
  ]);

  expectError(
    await failure(
      eb.putTargets({ Rule, Targets: [{ Id: "a".repeat(65), Arn: arn }] }),
    ),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{Id}' at 'targets.1.member.id' failed to satisfy constraint: Member must have length less than or equal to 64",
    ),
  );
  expectError(
    await failure(eb.putTargets({ Rule, Targets: [{ Id: "a b", Arn: arn }] })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{Id}' at 'targets.1.member.id' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+",
    ),
  );
  expectError(
    await failure(eb.removeTargets({ Rule, Ids: ["a b"] })),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '[{Id}]' at 'ids' failed to satisfy constraint: Member must satisfy constraint: [Member must have length less than or equal to 64, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [\\.\\-_A-Za-z0-9]+]",
    ),
  );
});

test("PutTargets with two targets of the same Id is ValidationException 400 'Parameter targets is not valid. Reason: More than one target with Id '{id}' is provided.', and adds neither", async () => {
  const { Name: Rule } = await rule("tgt-id-dup");
  const { arn } = await queue("tgt-id-dup");
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          { Id: "d", Arn: arn },
          { Id: "d", Arn: arn, Input: "1" },
        ],
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Parameter targets is not valid. Reason: More than one target with Id '{Id}' is provided.",
    ),
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("a PutTargets request whose second target is refused adds neither target: the call throws for the whole request instead of answering FailedEntries", async () => {
  const { Name: Rule } = await rule("tgt-batch-refused");
  const { arn } = await queue("tgt-batch-refused");
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          { Id: "a", Arn: arn },
          { Id: "b", Arn: arn, Input: "{x" },
        ],
      }),
    ),
    AwsInvalidInputError,
    invalid("JSON syntax error in input for target {Id}: {detail}"),
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});
