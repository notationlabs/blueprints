import { expect, test } from "vitest";
import { lambda } from "../helpers.ts";
import { fixtures } from "./sqs-helpers.ts";

const f = fixtures();

test("UUID and EventSourceMappingArn stay the same when UpdateEventSourceMapping changes the mapping's settings and moves it to another function", async () => {
  const Role = await f.role("esm-immutable");
  const { FunctionName } = await f.fn("esm-immutable", Role);
  const other = await f.fn("esm-immutable2", Role);
  const queue = await f.queue("esm-immutable");
  // A Disabled mapping takes each update at once, without a transition.
  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  const UUID = created.UUID!;
  const { EventSourceMappingArn } = created;
  expect(EventSourceMappingArn).toContain(UUID);

  for (const [input, changed] of [
    [
      { BatchSize: 100, MaximumBatchingWindowInSeconds: 5 },
      { BatchSize: 100, MaximumBatchingWindowInSeconds: 5 },
    ],
    [{ FunctionName: other.FunctionName! }, { FunctionArn: other.FunctionArn }],
  ]) {
    const expected = { UUID, EventSourceMappingArn, ...changed };
    expect(
      await lambda.updateEventSourceMapping({ UUID, ...input }),
    ).toMatchObject(expected);
    expect(await lambda.getEventSourceMapping({ UUID })).toMatchObject(
      expected,
    );
  }
});
