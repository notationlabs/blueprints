import { expect, test } from "vitest";
import { lambda, withoutMetadata } from "../helpers.ts";
import { fixtures, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("UpdateEventSourceMapping of an Enabled SQS mapping answers State Updating, keeps the fields it omits, and the State becomes Enabled", async () => {
  const Role = await f.role("esm-upd");
  const { FunctionName } = await f.fn("esm-upd", Role);
  const queue = await f.queue("esm-upd");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    BatchSize: 50,
    MaximumBatchingWindowInSeconds: 2,
    FunctionResponseTypes: ["ReportBatchItemFailures"],
  });
  await waitState(UUID!, "Enabled");

  const updated = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    ScalingConfig: { MaximumConcurrency: 5 },
  });
  expect(updated.State).toBe("Updating");
  const { read, seen } = await waitState(UUID!, "Enabled");
  console.log("Updating:", JSON.stringify(seen));
  expect(seen.map((s) => s.State)).toEqual(["Updating", "Enabled"]);
  expect(read).toMatchObject({
    BatchSize: 50,
    MaximumBatchingWindowInSeconds: 2,
    FunctionResponseTypes: ["ReportBatchItemFailures"],
    ScalingConfig: { MaximumConcurrency: 5 },
  });
});

test("UpdateEventSourceMapping sets and unsets BatchSize, MaximumBatchingWindowInSeconds, ScalingConfig, FilterCriteria and FunctionResponseTypes, and moves the mapping to another function", async () => {
  const Role = await f.role("esm-fields");
  const { FunctionName } = await f.fn("esm-fields", Role);
  const other = await f.fn("esm-fields2", Role);
  const queue = await f.queue("esm-fields");
  // A Disabled mapping takes each update at once, without a transition.
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  const update = async (input: object) => {
    const answer = withoutMetadata(
      await lambda.updateEventSourceMapping({ UUID: UUID!, ...input }),
    );
    const read = withoutMetadata(
      await lambda.getEventSourceMapping({ UUID: UUID! }),
    );
    expect(read).toEqual(answer);
    expect(read.State).toBe("Disabled");
    return read;
  };

  let read = await update({
    BatchSize: 100,
    MaximumBatchingWindowInSeconds: 5,
  });
  expect(read).toMatchObject({
    BatchSize: 100,
    MaximumBatchingWindowInSeconds: 5,
  });

  read = await update({ ScalingConfig: { MaximumConcurrency: 2 } });
  expect(read.ScalingConfig).toEqual({ MaximumConcurrency: 2 });
  // The fields that the update omits keep their values.
  expect(read).toMatchObject({
    BatchSize: 100,
    MaximumBatchingWindowInSeconds: 5,
  });
  read = await update({ ScalingConfig: { MaximumConcurrency: 1000 } });
  expect(read.ScalingConfig).toEqual({ MaximumConcurrency: 1000 });
  // An empty ScalingConfig unsets it: the read has no ScalingConfig.
  read = await update({ ScalingConfig: {} });
  expect(read).not.toHaveProperty("ScalingConfig");

  const Pattern = JSON.stringify({ body: { kind: ["a"] } });
  read = await update({ FilterCriteria: { Filters: [{ Pattern }] } });
  expect(read.FilterCriteria).toEqual({ Filters: [{ Pattern }] });
  // An empty FilterCriteria, or one with no Filters, unsets it.
  read = await update({ FilterCriteria: {} });
  expect(read).not.toHaveProperty("FilterCriteria");
  await update({ FilterCriteria: { Filters: [{ Pattern }] } });
  read = await update({ FilterCriteria: { Filters: [] } });
  expect(read).not.toHaveProperty("FilterCriteria");

  read = await update({ FunctionResponseTypes: ["ReportBatchItemFailures"] });
  expect(read.FunctionResponseTypes).toEqual(["ReportBatchItemFailures"]);
  read = await update({ FunctionResponseTypes: [] });
  expect(read.FunctionResponseTypes).toEqual([]);

  read = await update({ FunctionName: other.FunctionName! });
  expect(read.FunctionArn).toBe(other.FunctionArn);
  const listed = await lambda.listEventSourceMappings({
    FunctionName: FunctionName!,
  });
  expect(listed.EventSourceMappings).toEqual([]);
  // The update took none of the other fields back to their defaults.
  expect(read).toMatchObject({
    BatchSize: 100,
    MaximumBatchingWindowInSeconds: 5,
  });
});
