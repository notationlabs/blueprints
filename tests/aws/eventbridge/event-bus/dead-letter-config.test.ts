import { describe, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, queues } from "../helpers.ts";
import { internalFailure, invalid } from "./entries.ts";

const bus = buses();
const queue = queues();

describe("aws/eventbridge/event-bus DeadLetterConfig", () => {
  test("UpdateEventBus with DeadLetterConfig Arn '' removes the dead-letter queue: the answer and DescribeEventBus leave DeadLetterConfig out", async () => {
    const dlq = await queue("dlq-unset");
    const { Name } = await bus("dlq-unset", {
      DeadLetterConfig: { Arn: dlq.arn },
    });
    const answer = await eb.updateEventBus({
      Name,
      DeadLetterConfig: { Arn: "" },
    });
    expect(answer.DeadLetterConfig).toBeUndefined();
    expect(
      (await eb.describeEventBus({ Name })).DeadLetterConfig,
    ).toBeUndefined();
  });

  test("a DeadLetterConfig without Arn is refused by UpdateEventBus with a ValidationException, which keeps the queue, and by CreateEventBus with InternalFailure (500) 'UnknownError', which makes no bus", async () => {
    const dlq = await queue("dlq-empty");
    const { Name } = await bus("dlq-empty", {
      DeadLetterConfig: { Arn: dlq.arn },
    });
    const message =
      "Parameter DeadLetterConfig.Arn is not valid. Reason: Provide a valid SQS queue ARN, or an empty string to remove the dead-letter queue configuration.";
    const update = await failure(
      eb.updateEventBus({ Name, DeadLetterConfig: {} as never }),
    );
    expectError(update, AwsInvalidInputError, { ...invalid, message });
    expect((await eb.describeEventBus({ Name })).DeadLetterConfig).toEqual({
      Arn: dlq.arn,
    });
    bus.track(`${Name}-2`);
    const create = await failure(
      eb.createEventBus({ Name: `${Name}-2`, DeadLetterConfig: {} as never }),
    );
    expectError(create, AwsInvalidInputError, internalFailure);
    const missing = await failure(eb.describeEventBus({ Name: `${Name}-2` }));
    expect(missing.code).toBe("ResourceNotFoundException");
  });

  test("a DeadLetterConfig Arn that isn't an ARN is refused by CreateEventBus and UpdateEventBus with ValidationException 'Parameter {Arn} is not valid. Reason: Provided Arn is not in correct format.'", async () => {
    const { Name } = await bus("dlq-bad");
    const error = await failure(
      eb.updateEventBus({ Name, DeadLetterConfig: { Arn: "not-an-arn" } }),
    );
    const entry = {
      ...invalid,
      message:
        "Parameter {Arn} is not valid. Reason: Provided Arn is not in correct format.",
    };
    expectError(error, AwsInvalidInputError, entry);
    bus.track(`${Name}-2`);
    expectError(
      await failure(
        eb.createEventBus({
          Name: `${Name}-2`,
          DeadLetterConfig: { Arn: "not-an-arn" },
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  });

  test("CreateEventBus and UpdateEventBus accept the ARN of an SQS queue that doesn't exist, and DescribeEventBus returns it", async () => {
    const dlq = await queue("dlq-missing");
    const missing = `${dlq.arn}-missing`;
    const { Name } = await bus("dlq-missing", {
      DeadLetterConfig: { Arn: missing },
    });
    expect((await eb.describeEventBus({ Name })).DeadLetterConfig).toEqual({
      Arn: missing,
    });
    const other = await bus("dlq-missing-update");
    await eb.updateEventBus({
      Name: other.Name,
      DeadLetterConfig: { Arn: missing },
    });
    expect(
      (await eb.describeEventBus({ Name: other.Name })).DeadLetterConfig,
    ).toEqual({ Arn: missing });
  });
});
