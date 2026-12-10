import { expect, test } from "vitest";
import { lambda, withoutMetadata } from "../helpers.ts";
import { fixtures } from "./sqs-helpers.ts";

const f = fixtures();

test("ListEventSourceMappings finds a function's mappings by FunctionName and a queue's by EventSourceArn, as GetEventSourceMapping reads them, and MaxItems 1 pages with NextMarker", async () => {
  const Role = await f.role("esm-list");
  const { FunctionName, FunctionArn } = await f.fn("esm-list", Role);
  const first = await f.queue("esm-list");
  const second = await f.queue("esm-list2");
  const a = await f.mapping({
    EventSourceArn: first.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  const b = await f.mapping({
    EventSourceArn: second.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  const readA = withoutMetadata(
    await lambda.getEventSourceMapping({ UUID: a.UUID! }),
  );
  const readB = withoutMetadata(
    await lambda.getEventSourceMapping({ UUID: b.UUID! }),
  );

  const byQueue = withoutMetadata(
    await lambda.listEventSourceMappings({ EventSourceArn: first.arn }),
  );
  // One page, without a NextMarker.
  expect(byQueue).toEqual({ EventSourceMappings: [readA] });

  const byName = await lambda.listEventSourceMappings({
    FunctionName: FunctionName!,
  });
  const sorted = (list: typeof byName.EventSourceMappings) =>
    [...list!].sort((x, y) => x.UUID!.localeCompare(y.UUID!));
  expect(sorted(byName.EventSourceMappings)).toEqual(sorted([readA, readB]));
  const byArn = await lambda.listEventSourceMappings({
    FunctionName: FunctionArn!,
  });
  expect(sorted(byArn.EventSourceMappings)).toEqual(sorted([readA, readB]));

  const page1 = await lambda.listEventSourceMappings({
    FunctionName: FunctionName!,
    MaxItems: 1,
  });
  expect(page1.EventSourceMappings).toHaveLength(1);
  expect(page1.NextMarker).toEqual(expect.any(String));
  const page2 = withoutMetadata(
    await lambda.listEventSourceMappings({
      FunctionName: FunctionName!,
      MaxItems: 1,
      Marker: page1.NextMarker,
    }),
  );
  expect(page2.EventSourceMappings).toHaveLength(1);
  console.log("page 2 NextMarker:", page2.NextMarker);
  expect(
    sorted([...page1.EventSourceMappings!, ...page2.EventSourceMappings!]),
  ).toEqual(sorted([readA, readB]));

  // Both filters together find the one mapping of the queue and function.
  const both = await lambda.listEventSourceMappings({
    FunctionName: FunctionName!,
    EventSourceArn: second.arn,
  });
  expect(both.EventSourceMappings).toEqual([readB]);
});
