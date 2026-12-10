import { describe, expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  buses,
  eb,
  failure,
  name,
  rules,
  sdk,
  kmsKeys,
  queues,
} from "../helpers.ts";
import { hasRules } from "./entries.ts";

const bus = buses();
const rule = rules();
const key = kmsKeys();
const queue = queues();

// Whether a bus with the name exists.
async function exists(Name: string): Promise<boolean> {
  try {
    await sdk.describeEventBus({ Name });
    return true;
  } catch (error) {
    if ((error as { name?: string }).name === "ResourceNotFoundException") {
      return false;
    }
    throw error;
  }
}

describe("aws/eventbridge/event-bus delete", () => {
  test("DeleteEventBus of a bus with a rule is refused with ValidationException 'EventBus can't be deleted since it has rules.', the bus and the rule stay, and the bus is deleted once the rule is", async () => {
    const { Name } = await bus("with-rule");
    const { Name: Rule } = await rule("on-bus", { EventBusName: Name });
    const error = await failure(eb.deleteEventBus({ Name }));
    expectError(error, AwsPreconditionError, hasRules);
    expect(await exists(Name)).toBe(true);
    expect((await sdk.listRules({ EventBusName: Name })).Rules).toHaveLength(1);
    await sdk.deleteRule({ Name: Rule, EventBusName: Name });
    await eb.deleteEventBus({ Name });
    expect(await exists(Name)).toBe(false);
  });

  test("DeleteEventBus deletes a bus that has tags, a description, a KMS key, a dead-letter queue and a log config, without removing them first", async () => {
    const k = await key({ eventBridge: true, caller: true });
    const dlq = await queue("with-settings");
    const { Name } = await bus("with-settings", {
      Description: "d",
      KmsKeyIdentifier: k.arn,
      DeadLetterConfig: { Arn: dlq.arn },
      LogConfig: { Level: "INFO", IncludeDetail: "NONE" },
      Tags: [{ Key: "k", Value: "v" }],
    });
    await eb.deleteEventBus({ Name });
    expect(await exists(Name)).toBe(false);
  });

  test("in 5 rounds, DescribeEventBus and ListEventBuses return a bus at once after CreateEventBus and don't at once after DeleteEventBus, and the name can be created again at once", async () => {
    for (let round = 0; round < 5; round++) {
      const Name = name("lag");
      bus.track(Name);
      await eb.createEventBus({ Name });
      expect((await eb.describeEventBus({ Name })).Name).toBe(Name);
      expect(
        (await eb.listEventBuses({ NamePrefix: Name })).EventBuses,
      ).toHaveLength(1);
      await eb.deleteEventBus({ Name });
      expect(await exists(Name)).toBe(false);
      expect(
        (await eb.listEventBuses({ NamePrefix: Name })).EventBuses,
      ).toHaveLength(0);
      await eb.createEventBus({ Name });
      expect(await exists(Name)).toBe(true);
      await eb.deleteEventBus({ Name });
    }
  });
});
