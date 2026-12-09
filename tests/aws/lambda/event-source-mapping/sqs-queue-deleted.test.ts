import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { lambda, withoutMetadata } from "../helpers.ts";
import { fixtures, sqs, waitGone, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("Deleting the queue leaves its Enabled mapping unchanged for five minutes, which Get and List by the queue's ARN still read, and which takes an update and a delete", async () => {
  const Role = await f.role("esm-q-gone");
  const { FunctionName } = await f.fn("esm-q-gone", Role);
  const queue = await f.queue("esm-q-gone");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
  });
  const { read } = await waitState(UUID!, "Enabled");
  const before = withoutMetadata(read);

  await sqs.deleteQueue({ QueueUrl: queue.url });
  // In a run of seven minutes, the mapping didn't change at all: it stayed
  // Enabled, with StateTransitionReason USER_INITIATED and no
  // LastProcessingResult.
  const start = Date.now();
  while (Date.now() - start < 300_000) {
    expect(
      withoutMetadata(await lambda.getEventSourceMapping({ UUID: UUID! })),
    ).toEqual(before);
    await sleep(15_000);
  }
  const listed = await lambda.listEventSourceMappings({
    EventSourceArn: queue.arn,
  });
  expect(listed.EventSourceMappings).toEqual([before]);

  const updated = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    BatchSize: 5,
  });
  expect(updated.State).toBe("Updating");
  const { read: after } = await waitState(UUID!, "Enabled");
  expect(after.BatchSize).toBe(5);

  const deleted = await lambda.deleteEventSourceMapping({ UUID: UUID! });
  expect(deleted.State).toBe("Deleting");
  await waitGone(UUID!);
});
