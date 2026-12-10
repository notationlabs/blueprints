import { expect, test } from "vitest";
import { eb, queues, rules, withoutMetadata } from "../helpers.ts";

const rule = rules();
const queue = queues();

test("PutTargets with only Id and Arn answers FailedEntryCount 0 and FailedEntries []; ListTargetsByRule lists the target at once with only Id and Arn, without RetryPolicy, DeadLetterConfig or any input", async () => {
  const { Name: Rule } = await rule("tgt-create");
  const { arn } = await queue("tgt-create");

  const answer = withoutMetadata(
    await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] }),
  );
  expect(answer).toEqual({ FailedEntryCount: 0, FailedEntries: [] });

  const listed = withoutMetadata(await eb.listTargetsByRule({ Rule }));
  expect(listed).toEqual({ Targets: [{ Id: "t", Arn: arn }] });
});

test("PutTargets with Input, RetryPolicy and DeadLetterConfig sets them, and ListTargetsByRule reads them at once as sent", async () => {
  const { Name: Rule } = await rule("tgt-full");
  const { arn } = await queue("tgt-full");
  const dlq = await queue("tgt-full-dlq");
  const target = {
    Id: "t",
    Arn: arn,
    Input: '{"a":1}',
    RetryPolicy: { MaximumRetryAttempts: 3, MaximumEventAgeInSeconds: 120 },
    DeadLetterConfig: { Arn: dlq.arn },
  };

  await eb.putTargets({ Rule, Targets: [target] });
  const { Targets } = await eb.listTargetsByRule({ Rule });
  expect(Targets).toEqual([target]);
});

test("in 5 rounds, ListTargetsByRule lists a target at once after PutTargets, and doesn't at once after RemoveTargets", async () => {
  const { Name: Rule } = await rule("tgt-lag");
  const { arn } = await queue("tgt-lag");
  for (let round = 0; round < 5; round++) {
    const Id = `t${round}`;
    await eb.putTargets({ Rule, Targets: [{ Id, Arn: arn }] });
    expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
      { Id, Arn: arn },
    ]);
    await eb.removeTargets({ Rule, Ids: [Id] });
    expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
  }
});
