import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda } from "../helpers.ts";
import { fixtures, invalid, validation } from "./sqs-helpers.ts";

const f = fixtures();

const WINDOW_NEEDED =
  "Maximum batch window in seconds must be greater than 0 if maximum batch size is greater than 10";

test("CreateEventSourceMapping of an SQS queue refuses a BatchSize over 10 without a MaximumBatchingWindowInSeconds, or with a window of 0, and takes 10000 with a window", async () => {
  const Role = await f.role("esm-batch");
  const { FunctionName } = await f.fn("esm-batch", Role);
  const queue = await f.queue("esm-batch");
  const create = (input: object) =>
    f.mapping({
      EventSourceArn: queue.arn,
      FunctionName: FunctionName!,
      Enabled: false,
      ...input,
    });

  expectError(
    await failure(create({ BatchSize: 11 })),
    AwsInvalidInputError,
    invalid(WINDOW_NEEDED),
  );
  expectError(
    await failure(create({ BatchSize: 11, MaximumBatchingWindowInSeconds: 0 })),
    AwsInvalidInputError,
    invalid(WINDOW_NEEDED),
  );
  const created = await create({
    BatchSize: 10000,
    MaximumBatchingWindowInSeconds: 1,
  });
  expect(created.BatchSize).toBe(10000);
  expect(created.MaximumBatchingWindowInSeconds).toBe(1);
});

test("CreateEventSourceMapping refuses a BatchSize of 10001 or 0, a MaximumBatchingWindowInSeconds of 301 and a MaximumConcurrency of 1 or 1001 with ValidationException", async () => {
  const Role = await f.role("esm-range");
  const { FunctionName } = await f.fn("esm-range", Role);
  const queue = await f.queue("esm-range");
  const create = (input: object) =>
    f.mapping({
      EventSourceArn: queue.arn,
      FunctionName: FunctionName!,
      Enabled: false,
      ...input,
    });

  expectError(
    await failure(
      create({ BatchSize: 10001, MaximumBatchingWindowInSeconds: 1 }),
    ),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '10001' at 'batchSize' failed to satisfy constraint: Member must have value less than or equal to 10000",
    ),
  );
  expectError(
    await failure(create({ BatchSize: 0 })),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '0' at 'batchSize' failed to satisfy constraint: Member must have value greater than or equal to 1",
    ),
  );
  expectError(
    await failure(create({ MaximumBatchingWindowInSeconds: 301 })),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '301' at 'maximumBatchingWindowInSeconds' failed to satisfy constraint: Member must have value less than or equal to 300",
    ),
  );
  expectError(
    await failure(create({ ScalingConfig: { MaximumConcurrency: 1 } })),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '1' at 'scalingConfig.maximumConcurrency' failed to satisfy constraint: Member must have value greater than or equal to 2",
    ),
  );
  expectError(
    await failure(create({ ScalingConfig: { MaximumConcurrency: 1001 } })),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '1001' at 'scalingConfig.maximumConcurrency' failed to satisfy constraint: Member must have value less than or equal to 1000",
    ),
  );
});

test("UpdateEventSourceMapping refuses a BatchSize over 10 when the mapping's window is 0, but takes a window of 0 for a mapping whose BatchSize is over 10", async () => {
  const Role = await f.role("esm-batch-upd");
  const { FunctionName } = await f.fn("esm-batch-upd", Role);
  const queue = await f.queue("esm-batch-upd");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });

  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 20 }),
    ),
    AwsInvalidInputError,
    invalid(WINDOW_NEEDED),
  );
  await lambda.updateEventSourceMapping({
    UUID: UUID!,
    BatchSize: 100,
    MaximumBatchingWindowInSeconds: 5,
  });
  // Lambda checks the window only when the update sends a BatchSize.
  const zeroed = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    MaximumBatchingWindowInSeconds: 0,
  });
  expect(zeroed.BatchSize).toBe(100);
  expect(zeroed.MaximumBatchingWindowInSeconds).toBe(0);
  const read = await lambda.getEventSourceMapping({ UUID: UUID! });
  expect(read.BatchSize).toBe(100);
  expect(read.MaximumBatchingWindowInSeconds).toBe(0);
  // The same BatchSize, sent again, is refused.
  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 100 }),
    ),
    AwsInvalidInputError,
    invalid(WINDOW_NEEDED),
  );
});
