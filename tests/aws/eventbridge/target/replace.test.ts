import { expect, test } from "vitest";
import { eb, queues, rules, withoutMetadata } from "../helpers.ts";

const rule = rules();
const queue = queues();

test("PutTargets of an existing Id with the same input succeeds with FailedEntryCount 0, and the rule still has the one target as it was", async () => {
  const { Name: Rule } = await rule("tgt-same");
  const { arn } = await queue("tgt-same");
  const target = { Id: "t", Arn: arn, Input: '{"a":1}' };
  await eb.putTargets({ Rule, Targets: [target] });

  const answer = withoutMetadata(
    await eb.putTargets({ Rule, Targets: [target] }),
  );
  expect(answer).toEqual({ FailedEntryCount: 0, FailedEntries: [] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([target]);
});

test("PutTargets of an existing Id with other values replaces the target at once: the new Arn and Input, and the rule's other targets kept", async () => {
  const { Name: Rule } = await rule("tgt-other");
  const first = await queue("tgt-other-a");
  const second = await queue("tgt-other-b");
  const other = { Id: "other", Arn: first.arn };
  await eb.putTargets({
    Rule,
    Targets: [{ Id: "t", Arn: first.arn, Input: '{"a":1}' }, other],
  });

  await eb.putTargets({
    Rule,
    Targets: [{ Id: "t", Arn: second.arn, Input: '{"b":2}' }],
  });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    other,
    { Id: "t", Arn: second.arn, Input: '{"b":2}' },
  ]);
});

test("PutTargets of an existing Id removes the RoleArn, Input, RetryPolicy, DeadLetterConfig and SqsParameters that the request leaves out", async () => {
  const { Name: Rule } = await rule("tgt-omit");
  const { arn } = await queue("tgt-omit");
  const dlq = await queue("tgt-omit-dlq");
  await eb.putTargets({
    Rule,
    Targets: [
      {
        Id: "t",
        Arn: arn,
        RoleArn: `arn:aws:iam::${arn.split(":")[4]}:role/bp-tgt-unused`,
        Input: '{"a":1}',
        RetryPolicy: { MaximumRetryAttempts: 3, MaximumEventAgeInSeconds: 120 },
        DeadLetterConfig: { Arn: dlq.arn },
        SqsParameters: { MessageGroupId: "g" },
      },
    ],
  });

  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn },
  ]);
});

test("PutTargets with a RetryPolicy of only MaximumRetryAttempts removes the MaximumEventAgeInSeconds that the target had, and ListTargetsByRule reads the RetryPolicy without it", async () => {
  const { Name: Rule } = await rule("tgt-retry-part");
  const { arn } = await queue("tgt-retry-part");
  await eb.putTargets({
    Rule,
    Targets: [
      {
        Id: "t",
        Arn: arn,
        RetryPolicy: { MaximumRetryAttempts: 3, MaximumEventAgeInSeconds: 120 },
      },
    ],
  });

  await eb.putTargets({
    Rule,
    Targets: [{ Id: "t", Arn: arn, RetryPolicy: { MaximumRetryAttempts: 5 } }],
  });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn, RetryPolicy: { MaximumRetryAttempts: 5 } },
  ]);
});
