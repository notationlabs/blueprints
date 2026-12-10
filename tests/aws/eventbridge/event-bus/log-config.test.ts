import { describe, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure } from "../helpers.ts";
import { invalid } from "./entries.ts";

const bus = buses();

describe("aws/eventbridge/event-bus LogConfig", () => {
  test("a LogConfig without Level or without IncludeDetail is refused by CreateEventBus and UpdateEventBus with ValidationException 'Parameter {name} is not valid.', and UpdateEventBus keeps the LogConfig", async () => {
    const LogConfig = { Level: "INFO", IncludeDetail: "FULL" } as const;
    const { Name } = await bus("log-partial", { LogConfig });
    for (const [partial, member] of [
      [{ IncludeDetail: "NONE" }, "Level"],
      [{ Level: "ERROR" }, "IncludeDetail"],
      [{}, "Level"],
    ] as const) {
      const message = `Parameter ${member} is not valid.`;
      const update = await failure(
        eb.updateEventBus({ Name, LogConfig: partial as never }),
      );
      expectError(update, AwsInvalidInputError, { ...invalid, message });
      expect(update.message).toBe(message);
      bus.track(`${Name}-2`);
      const create = await failure(
        eb.createEventBus({ Name: `${Name}-2`, LogConfig: partial as never }),
      );
      expectError(create, AwsInvalidInputError, { ...invalid, message });
    }
    expect((await eb.describeEventBus({ Name })).LogConfig).toEqual(LogConfig);
  });

  test("UpdateEventBus with Level OFF and IncludeDetail NONE doesn't remove the LogConfig: DescribeEventBus still returns it", async () => {
    const { Name } = await bus("log-off", {
      LogConfig: { Level: "TRACE", IncludeDetail: "FULL" },
    });
    const off = { Level: "OFF", IncludeDetail: "NONE" } as const;
    expect(
      (await eb.updateEventBus({ Name, LogConfig: off })).LogConfig,
    ).toEqual(off);
    expect((await eb.describeEventBus({ Name })).LogConfig).toEqual(off);
  });
});
