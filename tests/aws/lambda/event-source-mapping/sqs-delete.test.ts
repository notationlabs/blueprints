import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  destroyFunction,
  failure,
  lambda,
  withoutMetadata,
} from "../helpers.ts";
import { fixtures, updateInUse, waitGone, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("DeleteEventSourceMapping answers the mapping in State Deleting, which Get and List read until it is gone, and a second delete or an update while Deleting is refused with ResourceInUseException", async () => {
  const Role = await f.role("esm-delete");
  const { FunctionName } = await f.fn("esm-delete", Role);
  const queue = await f.queue("esm-delete");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
  });
  const { read: before } = await waitState(UUID!, "Enabled");

  const start = Date.now();
  const deleted = withoutMetadata(
    await lambda.deleteEventSourceMapping({ UUID: UUID! }),
  );
  // The mapping as it was, in State Deleting.
  expect(deleted).toEqual({
    ...withoutMetadata(before),
    State: "Deleting",
    LastModified: deleted.LastModified,
  });
  expect((await lambda.getEventSourceMapping({ UUID: UUID! })).State).toBe(
    "Deleting",
  );
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings!.map((m) => [m.UUID, m.State])).toEqual([
    [UUID, "Deleting"],
  ]);

  expectError(
    await failure(lambda.deleteEventSourceMapping({ UUID: UUID! })),
    AwsUnavailableError,
    {
      code: "ResourceInUseException",
      status: 400,
      message: "Cannot delete the event source mapping because it is in use.",
    },
  );
  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 5 }),
    ),
    AwsUnavailableError,
    updateInUse,
  );

  const gone = await waitGone(UUID!);
  console.log("Deleting:", JSON.stringify(gone), Date.now() - start);
  expect(gone.seen.map((s) => s.State)).toEqual(["Deleting"]);
  expect(gone.ms).toBeLessThan(120_000);
});

test("DeleteEventSourceMapping of a Disabled mapping answers State Deleting, and the mapping is gone within seconds", async () => {
  const Role = await f.role("esm-delete-off");
  const { FunctionName } = await f.fn("esm-delete-off", Role);
  const queue = await f.queue("esm-delete-off");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  const deleted = await lambda.deleteEventSourceMapping({ UUID: UUID! });
  expect(deleted.State).toBe("Deleting");
  const gone = await waitGone(UUID!);
  console.log("Deleting a Disabled mapping:", JSON.stringify(gone));
  // In the runs, Get answered not found at once, where an Enabled mapping
  // stays Deleting for some 10 seconds.
  expect(gone.ms).toBeLessThan(10_000);
});

test("Deleting the function leaves its Enabled mapping, which Get, and List by the queue or by the deleted function's name, still read, Enabled", async () => {
  const Role = await f.role("esm-orphan");
  const { FunctionName, FunctionArn } = await f.fn("esm-orphan", Role);
  const queue = await f.queue("esm-orphan");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
  });
  const { read: before } = await waitState(UUID!, "Enabled");

  await destroyFunction(FunctionName!);
  // A minute after the function is gone.
  await sleep(60_000);
  const read = withoutMetadata(
    await lambda.getEventSourceMapping({ UUID: UUID! }),
  );
  expect(read).toEqual(withoutMetadata(before));
  expect(read.FunctionArn).toBe(FunctionArn);
  const byQueue = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(byQueue.EventSourceMappings).toEqual([read]);
  const byFunction = await lambda.listEventSourceMappings({
    FunctionName: FunctionName!,
  });
  expect(byFunction.EventSourceMappings).toEqual([read]);
  // The mapping is deleted after the file's tests, as any other.
});
