import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda } from "../helpers.ts";
import { fixtures, invalid } from "./sqs-helpers.ts";

const f = fixtures();

// The test account can't make a Kinesis stream, the source that
// AT_TIMESTAMP is for. An SQS queue refuses the timestamp, which shows that
// the client sends it.
test("CreateEventSourceMapping of an SQS queue refuses StartingPositionTimestamp, a Date, with 'Timestamp is not valid for SQS event sources.', and makes no mapping", async () => {
  const Role = await f.role("esm-timestamp");
  const { FunctionName } = await f.fn("esm-timestamp", Role);
  const queue = await f.queue("esm-timestamp");
  const error = await failure(
    f.mapping({
      EventSourceArn: queue.arn,
      FunctionName: FunctionName!,
      StartingPositionTimestamp: new Date(Date.now() - 60_000),
    }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid("Timestamp is not valid for SQS event sources."),
  );
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings).toEqual([]);
});
