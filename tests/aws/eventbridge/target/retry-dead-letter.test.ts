import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type PutTargetsInput,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  eb,
  failure,
  name,
  queues,
  region,
  rules,
} from "../helpers.ts";

const rule = rules();
const queue = queues();

type Target = Omit<PutTargetsInput["Targets"][number], "Id" | "Arn">;

// The aws/eventbridge/target entry of a value that PutTargets refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

async function setup(label: string) {
  const { Name: Rule } = await rule(label);
  const { arn } = await queue(label);
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
  const put = (target: Target) =>
    eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn, ...target }] });
  const read = async () => (await eb.listTargetsByRule({ Rule })).Targets;
  return { arn, put, read };
}

test("MaximumRetryAttempts 0 and 185 and MaximumEventAgeInSeconds 60 and 86,400 are accepted; -1, 186, 59 and 86,401 are ValidationException 400 for the range, and change nothing", async () => {
  const { arn, put, read } = await setup("tgt-retry");
  for (const RetryPolicy of [
    { MaximumRetryAttempts: 0, MaximumEventAgeInSeconds: 60 },
    { MaximumRetryAttempts: 185, MaximumEventAgeInSeconds: 86400 },
  ]) {
    await put({ RetryPolicy });
    expect(await read()).toEqual([{ Id: "t", Arn: arn, RetryPolicy }]);
  }
  const cases: Array<[Target["RetryPolicy"], string]> = [
    [
      { MaximumRetryAttempts: -1 },
      "1 validation error detected: Value '-1' at 'targets.1.member.retryPolicy.maximumRetryAttempts' failed to satisfy constraint: Member must have value greater than or equal to 0",
    ],
    [
      { MaximumRetryAttempts: 186 },
      "1 validation error detected: Value '186' at 'targets.1.member.retryPolicy.maximumRetryAttempts' failed to satisfy constraint: Member must have value less than or equal to 185",
    ],
    [
      { MaximumEventAgeInSeconds: 59 },
      "1 validation error detected: Value '59' at 'targets.1.member.retryPolicy.maximumEventAgeInSeconds' failed to satisfy constraint: Member must have value greater than or equal to 60",
    ],
    [
      { MaximumEventAgeInSeconds: 86401 },
      "1 validation error detected: Value '86401' at 'targets.1.member.retryPolicy.maximumEventAgeInSeconds' failed to satisfy constraint: Member must have value less than or equal to 86400",
    ],
  ];
  for (const [RetryPolicy, message] of cases) {
    expectError(
      await failure(put({ RetryPolicy })),
      AwsInvalidInputError,
      invalid(message),
    );
  }
  expect(await read()).toEqual([
    {
      Id: "t",
      Arn: arn,
      RetryPolicy: {
        MaximumRetryAttempts: 185,
        MaximumEventAgeInSeconds: 86400,
      },
    },
  ]);
});

test("an empty RetryPolicy is ValidationException 400 'At least one Retry Policy property is required.'", async () => {
  const { put } = await setup("tgt-retry-empty");
  expectError(
    await failure(put({ RetryPolicy: {} })),
    AwsInvalidInputError,
    invalid("At least one Retry Policy property is required."),
  );
});

test("a DeadLetterConfig with the ARN of an SQS queue that doesn't exist is accepted and read back", async () => {
  const { arn, put, read } = await setup("tgt-dlq-missing");
  const DeadLetterConfig = {
    Arn: `arn:aws:sqs:${region}:${await accountId()}:${name("tgt-dlq-missing")}`,
  };
  await put({ DeadLetterConfig });
  expect(await read()).toEqual([{ Id: "t", Arn: arn, DeadLetterConfig }]);
});

test("PutTargets refuses a DeadLetterConfig with the ARN of a Lambda function, of a FIFO queue, a string that isn't an ARN, or no Arn, each with ValidationException 400, and changes nothing", async () => {
  const { arn, put, read } = await setup("tgt-dlq-bad");
  const fifo = await queue("tgt-dlq-fifo", true);
  const account = await accountId();
  const cases: Array<[Target["DeadLetterConfig"], string]> = [
    [
      { Arn: `arn:aws:lambda:${region}:${account}:function:bp-nope` },
      "lambda is not supported as a dead letter resource.",
    ],
    [{ Arn: fifo.arn }, "SQS FIFO is not supported by Dead Letter Queues."],
    [
      { Arn: "garbage" },
      "Parameter garbage is not valid. Reason: Provided Arn is not in correct format.",
    ],
    [
      {} as never,
      "Parameter null is not valid. Reason: Provided Arn is not in correct format.",
    ],
  ];
  for (const [DeadLetterConfig, message] of cases) {
    expectError(
      await failure(put({ DeadLetterConfig })),
      AwsInvalidInputError,
      invalid(message),
    );
  }
  expect(await read()).toEqual([{ Id: "t", Arn: arn }]);
});
