import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, sdk } from "../helpers.ts";
import { fixtures, invalid } from "./sqs-helpers.ts";

const f = fixtures();

const unsupported = (field: string) =>
  invalid(
    `Unsupported ${field} parameter for given event source mapping type.`,
  );

// The fields of stream, Kafka and Amazon MQ sources, and the answer to each
// for an SQS queue.
const refused: Array<[string, unknown, ReturnType<typeof invalid>]> = [
  [
    "StartingPosition",
    "LATEST",
    invalid("StartingPosition is not valid for SQS event sources."),
  ],
  ["ParallelizationFactor", 2, unsupported("ParallelizationFactor")],
  [
    "BisectBatchOnFunctionError",
    true,
    unsupported("BisectBatchOnFunctionError"),
  ],
  ["MaximumRetryAttempts", 1, unsupported("MaximumRetryAttempts")],
  ["MaximumRecordAgeInSeconds", 100, unsupported("MaximumRecordAgeInSeconds")],
  ["TumblingWindowInSeconds", 10, unsupported("TumblingWindowInSeconds")],
  [
    "DestinationConfig",
    { OnFailure: { Destination: "QUEUE" } },
    unsupported("DestinationConfig"),
  ],
  ["LoggingConfig", { SystemLogLevel: "INFO" }, unsupported("LoggingConfig")],
];

test("CreateEventSourceMapping of an SQS queue refuses StartingPosition, ParallelizationFactor, BisectBatchOnFunctionError, MaximumRetryAttempts, MaximumRecordAgeInSeconds, TumblingWindowInSeconds, DestinationConfig, LoggingConfig and Topics, and UpdateEventSourceMapping refuses those that it has", async () => {
  const Role = await f.role("esm-fields-sqs");
  const { FunctionName } = await f.fn("esm-fields-sqs", Role);
  const queue = await f.queue("esm-fields-sqs");
  const fill = (value: unknown) =>
    JSON.parse(JSON.stringify(value).replace('"QUEUE"', `"${queue.arn}"`));

  for (const [field, value, entry] of refused) {
    const error = await failure(
      f.mapping({
        EventSourceArn: queue.arn,
        FunctionName: FunctionName!,
        [field]: fill(value),
      } as never),
    );
    expectError(error, AwsInvalidInputError, entry);
  }
  expectError(
    await failure(
      f.mapping({
        EventSourceArn: queue.arn,
        FunctionName: FunctionName!,
        Topics: ["orders"],
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Unsupported Topics parameter for given event source mapping type.",
    ),
  );

  // No refused create made a mapping.
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings).toEqual([]);

  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  // UpdateEventSourceMapping has no StartingPosition, Topics or Queues.
  for (const [field, value, entry] of refused.slice(1)) {
    const error = await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, [field]: fill(value) }),
    );
    expectError(error, AwsInvalidInputError, entry);
  }
});

test("CreateEventSourceMapping of an SQS queue takes Queues, the Amazon MQ field, and the mapping doesn't have it", async () => {
  const Role = await f.role("esm-queues");
  const { FunctionName } = await f.fn("esm-queues", Role);
  const queue = await f.queue("esm-queues");

  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
    Queues: ["orders"],
  });
  expect(created).not.toHaveProperty("Queues");
  const read = await sdk.getEventSourceMapping({ UUID: created.UUID! });
  expect(read).not.toHaveProperty("Queues");
});
