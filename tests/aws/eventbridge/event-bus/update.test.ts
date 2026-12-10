import { describe, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, queues, withoutMetadata } from "../helpers.ts";
import { invalid } from "./entries.ts";

const bus = buses();
const queue = queues();

describe("aws/eventbridge/event-bus update", () => {
  test("UpdateEventBus keeps the fields that the request leaves out, answers the bus's Arn, Name and settings, and the next DescribeEventBus returns the change with a later LastModifiedTime", async () => {
    const dlq = await queue("update");
    const settings = {
      DeadLetterConfig: { Arn: dlq.arn },
      LogConfig: { Level: "ERROR", IncludeDetail: "NONE" },
    } as const;
    const { Name, EventBusArn } = await bus("update", {
      Description: "first",
      ...settings,
    });
    const before = await eb.describeEventBus({ Name });
    const answer = withoutMetadata(
      await eb.updateEventBus({ Name, Description: "second" }),
    );
    expect(answer).toEqual({
      Arn: EventBusArn,
      Name,
      Description: "second",
      ...settings,
    });
    const after = withoutMetadata(await eb.describeEventBus({ Name }));
    expect(after).toEqual({
      Name,
      Arn: EventBusArn,
      Description: "second",
      ...settings,
      CreationTime: before.CreationTime,
      LastModifiedTime: after.LastModifiedTime,
    });
    expect(Number(after.LastModifiedTime)).toBeGreaterThan(
      Number(before.LastModifiedTime),
    );
  });

  test("UpdateEventBus with only Name keeps the bus's settings and answers them", async () => {
    const { Name, EventBusArn } = await bus("update-none", {
      Description: "kept",
    });
    expect(withoutMetadata(await eb.updateEventBus({ Name }))).toEqual({
      Arn: EventBusArn,
      Name,
      Description: "kept",
    });
    const { LastModifiedTime, ...after } = withoutMetadata(
      await eb.describeEventBus({ Name }),
    );
    expect(after).toEqual({
      Name,
      Arn: EventBusArn,
      Description: "kept",
      CreationTime: after.CreationTime,
    });
  });

  test("UpdateEventBus with an empty Description removes it: the answer, DescribeEventBus and ListEventBuses leave Description out", async () => {
    const { Name } = await bus("unset-description", { Description: "gone" });
    expect(
      (await eb.updateEventBus({ Name, Description: "" })).Description,
    ).toBeUndefined();
    expect((await eb.describeEventBus({ Name })).Description).toBeUndefined();
    const { EventBuses } = await eb.listEventBuses({ NamePrefix: Name });
    expect(EventBuses![0]!.Description).toBeUndefined();
  });

  test("a Description of 512 characters is accepted, and 513 is refused with a ValidationException of the length by CreateEventBus and UpdateEventBus, which keeps the description", async () => {
    const { Name } = await bus("description", {
      Description: "a".repeat(512),
    });
    const message =
      "1 validation error detected: Value '{Description}' at 'description' failed to satisfy constraint: Member must have length less than or equal to 512";
    const update = await failure(
      eb.updateEventBus({ Name, Description: "b".repeat(513) }),
    );
    expectError(update, AwsInvalidInputError, { ...invalid, message });
    expect((await eb.describeEventBus({ Name })).Description).toBe(
      "a".repeat(512),
    );
    bus.track(`${Name}-2`);
    const create = await failure(
      eb.createEventBus({
        Name: `${Name}-2`,
        Description: "b".repeat(513),
      }),
    );
    expectError(create, AwsInvalidInputError, { ...invalid, message });
  });
});
