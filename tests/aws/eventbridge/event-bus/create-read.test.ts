import { describe, expect, test } from "vitest";
import {
  accountId,
  buses,
  eb,
  queues,
  region,
  sdk,
  withoutMetadata,
} from "../helpers.ts";

const bus = buses();
const queue = queues();

describe("aws/eventbridge/event-bus create and read", () => {
  test("CreateEventBus with only Name answers EventBusArn only, and DescribeEventBus reads the bus at once with Name, Arn, CreationTime and LastModifiedTime", async () => {
    const { Name, ...created } = await bus("create");
    const arn = `arn:aws:events:${region}:${await accountId()}:event-bus/${Name}`;
    expect(withoutMetadata(created)).toEqual({ EventBusArn: arn });
    const read = withoutMetadata(await eb.describeEventBus({ Name }));
    expect(Object.keys(read).sort()).toEqual([
      "Arn",
      "CreationTime",
      "LastModifiedTime",
      "Name",
    ]);
    expect(read.Name).toBe(Name);
    expect(read.Arn).toBe(arn);
    // The SDK parses the timestamps into Dates.
    expect(read.CreationTime).toBeInstanceOf(Date);
    expect(read.LastModifiedTime).toEqual(read.CreationTime);
  });

  test("CreateEventBus with Description, DeadLetterConfig, LogConfig and Tags answers them but not Tags; DescribeEventBus reads them; a ListEventBuses entry has Name, Arn, Description, CreationTime and LastModifiedTime only; ListTagsForResource reads the tags", async () => {
    const dlq = await queue("dlq");
    const input = {
      Description: "a bus",
      DeadLetterConfig: { Arn: dlq.arn },
      LogConfig: { Level: "INFO", IncludeDetail: "FULL" },
    } as const;
    const { Name, ...created } = await bus("create-full", {
      ...input,
      Tags: [{ Key: "k", Value: "v" }],
    });
    const arn = `arn:aws:events:${region}:${await accountId()}:event-bus/${Name}`;
    expect(withoutMetadata(created)).toEqual({ EventBusArn: arn, ...input });
    const read = withoutMetadata(await eb.describeEventBus({ Name }));
    expect(read).toEqual({
      Name,
      Arn: arn,
      ...input,
      CreationTime: read.CreationTime,
      LastModifiedTime: read.CreationTime,
    });
    const { EventBuses } = await eb.listEventBuses({ NamePrefix: Name });
    expect(EventBuses).toEqual([
      {
        Name,
        Arn: arn,
        Description: "a bus",
        CreationTime: read.CreationTime,
        LastModifiedTime: read.LastModifiedTime,
      },
    ]);
    expect(
      withoutMetadata(await eb.listTagsForResource({ ResourceARN: arn })),
    ).toEqual({ Tags: [{ Key: "k", Value: "v" }] });
  });

  test("DescribeEventBus takes the bus's ARN as Name", async () => {
    const { Name, EventBusArn } = await bus("by-arn");
    const read = await eb.describeEventBus({ Name: EventBusArn });
    expect(read.Name).toBe(Name);
    expect(read.Arn).toBe(EventBusArn);
  });

  test("DescribeEventBus without Name reads the account's default bus", async () => {
    // Reads only; nothing changes the default bus.
    const read = await sdk.describeEventBus({});
    expect(read.Name).toBe("default");
    expect(read.Arn).toBe(
      `arn:aws:events:${region}:${await accountId()}:event-bus/default`,
    );
  });
});
