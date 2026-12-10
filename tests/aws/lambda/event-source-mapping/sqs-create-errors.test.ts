import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, name } from "../helpers.ts";
import { fixtures, invalid, NO_RECEIVE } from "./sqs-helpers.ts";

const f = fixtures();

test("CreateEventSourceMapping refuses a function or a queue that doesn't exist with InvalidParameterValueException", async () => {
  const Role = await f.role("esm-missing");
  const { FunctionName } = await f.fn("esm-missing", Role);
  const queue = await f.queue("esm-missing");

  expectError(
    await failure(
      f.mapping({ EventSourceArn: queue.arn, FunctionName: name("esm-none") }),
    ),
    AwsInvalidInputError,
    invalid("Function does not exist"),
  );
  expectError(
    await failure(
      f.mapping({
        EventSourceArn: `${queue.arn}-none`,
        FunctionName: FunctionName!,
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Error occurred while ReceiveMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.",
    ),
  );
});

test("CreateEventSourceMapping refuses a function whose role can't receive the queue's messages with InvalidParameterValueException", async () => {
  const Role = await f.bareRole("esm-bare");
  const { FunctionName } = await f.fn("esm-bare", Role);
  const queue = await f.queue("esm-bare");

  // The role has had no permissions since it was made, so the refusal isn't
  // IAM's delay.
  expectError(
    await failure(
      lambda.createEventSourceMapping({
        EventSourceArn: queue.arn,
        FunctionName: FunctionName!,
      }),
    ),
    AwsInvalidInputError,
    invalid(NO_RECEIVE),
  );
});

test("CreateEventSourceMapping of a queue and function that already have a mapping is refused with ResourceConflictException, which names the mapping's UUID, and a second function can have a mapping of the same queue", async () => {
  const Role = await f.role("esm-dup");
  const first = await f.fn("esm-dup", Role);
  const second = await f.fn("esm-dup2", Role);
  const queue = await f.queue("esm-dup");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: first.FunctionName!,
    Enabled: false,
  });

  const message = `An event source mapping with SQS arn (" ${queue.arn} ") and function (" ${first.FunctionName} ") already exists. Please update or delete the existing mapping with UUID ${UUID}`;
  const conflict = {
    code: "ResourceConflictException",
    status: 409,
    message:
      'An event source mapping with SQS arn (" {arn} ") and function (" {function} ") already exists. Please update or delete the existing mapping with UUID {uuid}',
  };
  const byName = await failure(
    f.mapping({ EventSourceArn: queue.arn, FunctionName: first.FunctionName! }),
  );
  expectError(byName, AwsAlreadyExistsError, conflict);
  expect(byName.message).toBe(message);
  // The function's ARN is the same function; the message names it by name.
  const byArn = await failure(
    f.mapping({ EventSourceArn: queue.arn, FunctionName: first.FunctionArn! }),
  );
  expectError(byArn, AwsAlreadyExistsError, conflict);
  expect(byArn.message).toBe(message);

  const other = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: second.FunctionName!,
    Enabled: false,
  });
  expect(other.UUID).not.toBe(UUID);
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings!.map((m) => m.UUID).sort()).toEqual(
    [UUID, other.UUID].sort(),
  );
});
