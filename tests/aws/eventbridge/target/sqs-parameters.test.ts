import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { accountId, eb, failure, queues, region, rules } from "../helpers.ts";

const rule = rules();
const queue = queues();

// The aws/eventbridge/target entry of a value that PutTargets refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

test("PutTargets of a FIFO queue without SqsParameters is ValidationException 400 'Parameter(s) SqsParameters must be specified for target: {id}.', and with SqsParameters without a MessageGroupId 'Parameter(s) MessageGroupId not valid for target: {id}.'; with a MessageGroupId it is accepted and read back", async () => {
  const { Name: Rule } = await rule("tgt-fifo");
  const fifo = await queue("tgt-fifo", true);
  expectError(
    await failure(
      eb.putTargets({ Rule, Targets: [{ Id: "f", Arn: fifo.arn }] }),
    ),
    AwsInvalidInputError,
    invalid("Parameter(s) SqsParameters must be specified for target: {Id}."),
  );
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [{ Id: "f", Arn: fifo.arn, SqsParameters: {} }],
      }),
    ),
    AwsInvalidInputError,
    invalid("Parameter(s) MessageGroupId not valid for target: {Id}."),
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);

  const target = {
    Id: "f",
    Arn: fifo.arn,
    SqsParameters: { MessageGroupId: "g" },
  };
  await eb.putTargets({ Rule, Targets: [target] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([target]);
});

test("a MessageGroupId of 100 characters is accepted, and of 101 is ValidationException 400 'Member must have length less than or equal to 100'", async () => {
  const { Name: Rule } = await rule("tgt-group-len");
  const fifo = await queue("tgt-group-len", true);
  const put = (MessageGroupId: string) =>
    eb.putTargets({
      Rule,
      Targets: [{ Id: "f", Arn: fifo.arn, SqsParameters: { MessageGroupId } }],
    });
  await put("a".repeat(100));
  expectError(
    await failure(put("a".repeat(101))),
    AwsInvalidInputError,
    invalid(
      "1 validation error detected: Value '{value}' at 'targets.1.member.sqsParameters.messageGroupId' failed to satisfy constraint: Member must have length less than or equal to 100",
    ),
  );
});

test("SqsParameters on a standard queue and on a Lambda function are accepted and read back", async () => {
  const { Name: Rule } = await rule("tgt-group-other");
  const { arn } = await queue("tgt-group-other");
  const targets = [
    { Id: "q", Arn: arn, SqsParameters: { MessageGroupId: "g" } },
    {
      Id: "l",
      Arn: `arn:aws:lambda:${region}:${await accountId()}:function:bp-nope`,
      SqsParameters: { MessageGroupId: "g" },
    },
  ];
  await eb.putTargets({ Rule, Targets: targets });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    targets[1],
    targets[0],
  ]);
});
