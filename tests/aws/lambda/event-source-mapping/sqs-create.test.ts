import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, region, withoutMetadata } from "../helpers.ts";
import { fixtures, updateInUse, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("CreateEventSourceMapping of an SQS queue answers State Creating with the defaults, GetEventSourceMapping reads the same at once, an update while Creating is refused, and the State becomes Enabled", async () => {
  const Role = await f.role("esm-create");
  const { FunctionName, FunctionArn } = await f.fn("esm-create", Role);
  const queue = await f.queue("esm-create");

  const start = Date.now();
  const created = withoutMetadata(
    await f.mapping({ EventSourceArn: queue.arn, FunctionName: FunctionName! }),
  );
  const { UUID, LastModified } = created;
  const account = queue.arn.split(":")[4];
  // The unqualified ARN of the function, and no Tags, StartingPosition,
  // FilterCriteria, ScalingConfig or MetricsConfig.
  expect(created).toEqual({
    UUID,
    BatchSize: 10,
    MaximumBatchingWindowInSeconds: 0,
    EventSourceArn: queue.arn,
    FunctionArn,
    LastModified,
    State: "Creating",
    StateTransitionReason: "USER_INITIATED",
    FunctionResponseTypes: [],
    EventSourceMappingArn: `arn:aws:lambda:${region}:${account}:event-source-mapping:${UUID}`,
  });
  expect(UUID).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(FunctionArn).toMatch(/:function:[^:]+$/);
  expect(LastModified).toBeInstanceOf(Date);

  const read = withoutMetadata(
    await lambda.getEventSourceMapping({ UUID: UUID! }),
  );
  expect(read).toEqual(created);

  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 5 }),
    ),
    AwsUnavailableError,
    updateInUse,
  );

  const { read: enabled, seen } = await waitState(UUID!, "Enabled");
  console.log("Creating to Enabled:", JSON.stringify(seen), Date.now() - start);
  expect(seen.map((s) => s.State)).toEqual(["Creating", "Enabled"]);
  // In the runs, 15 to 20 seconds.
  expect(seen[1]!.ms).toBeLessThan(120_000);
  // Only the State changes; LastModified stays the time of the create.
  expect(withoutMetadata(enabled)).toEqual({ ...created, State: "Enabled" });
});
