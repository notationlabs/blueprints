import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { eb, failure, queues, rules } from "../helpers.ts";

const rule = rules();
const queue = queues();

const limitExceeded = {
  kind: "quota",
  code: "LimitExceededException",
  status: 400,
  message: "The requested resource exceeds the maximum number allowed.",
};

test("a rule accepts 5 targets; a sixth is LimitExceededException 400 'The requested resource exceeds the maximum number allowed.' and adds nothing, while PutTargets of one of the 5 with another Input still succeeds", async () => {
  const { Name: Rule } = await rule("tgt-limit");
  const { arn } = await queue("tgt-limit");
  const targets = [1, 2, 3, 4, 5].map((i) => ({ Id: `t${i}`, Arn: arn }));
  await eb.putTargets({ Rule, Targets: targets });

  expectError(
    await failure(eb.putTargets({ Rule, Targets: [{ Id: "t6", Arn: arn }] })),
    AwsQuotaExceededError,
    limitExceeded,
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual(targets);

  await eb.putTargets({ Rule, Targets: [{ Id: "t5", Arn: arn, Input: "1" }] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    ...targets.slice(0, 4),
    { Id: "t5", Arn: arn, Input: "1" },
  ]);
});

test("PutTargets of 6 targets on a rule without targets is LimitExceededException 400 and adds none of them", async () => {
  const { Name: Rule } = await rule("tgt-limit-batch");
  const { arn } = await queue("tgt-limit-batch");
  const targets = [1, 2, 3, 4, 5, 6].map((i) => ({ Id: `t${i}`, Arn: arn }));
  expectError(
    await failure(eb.putTargets({ Rule, Targets: targets })),
    AwsQuotaExceededError,
    limitExceeded,
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("PutTargets and RemoveTargets of 11 entries are ValidationException 400 'At most 10 targets allowed for each request.'", async () => {
  const { Name: Rule } = await rule("tgt-limit-request");
  const { arn } = await queue("tgt-limit-request");
  const ids = Array.from({ length: 11 }, (_, i) => `t${i}`);
  expectError(
    await failure(
      eb.putTargets({ Rule, Targets: ids.map((Id) => ({ Id, Arn: arn })) }),
    ),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At most 10 targets allowed for each request.",
    },
  );
  expectError(
    await failure(eb.removeTargets({ Rule, Ids: ids })),
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "ValidationException",
      status: 400,
      message: "At most 10 targets allowed for each request.",
    },
  );
});
