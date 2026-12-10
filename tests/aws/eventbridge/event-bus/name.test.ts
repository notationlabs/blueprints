import { describe, expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name, sdk } from "../helpers.ts";
import { busExists, busNotFound, invalid } from "./entries.ts";

const bus = buses();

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

describe("aws/eventbridge/event-bus name", () => {
  test("a name of 256 characters is accepted, and 257 is refused with a ValidationException of the length", async () => {
    const base = name("len");
    const long = base + "a".repeat(256 - base.length);
    await bus("len", { Name: long });
    const error = await failure(eb.createEventBus({ Name: long + "a" }));
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message:
        "1 validation error detected: Value '{Name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 256",
    });
  });

  test("a name may contain a-z A-Z 0-9 . - _", async () => {
    const Name = `${name("chars")}.AZ_az-09`;
    await bus("chars", { Name });
    expect(await exists(Name)).toBe(true);
  });

  test("a name with a character outside A-Z a-z 0-9 . - _ /, such as * or :, or an empty name, is refused with a ValidationException of the pattern", async () => {
    for (const bad of [`${name("star")}*`, `${name("colon")}:`, ""]) {
      const error = await failure(eb.createEventBus({ Name: bad }));
      expectError(error, AwsInvalidInputError, {
        ...invalid,
        message:
          "{count} validation error{s} detected: {other}Value '{Name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [/\\.\\-_A-Za-z0-9]+",
      });
    }
  });

  test("a custom bus's name with / is refused with ValidationException 'Event bus name must not contain '/'.'", async () => {
    const error = await failure(
      eb.createEventBus({ Name: `${name("slash")}/x` }),
    );
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message: "Event bus name must not contain '/'.",
    });
  });

  test("a custom bus's name that begins with aws. is refused with ValidationException 'EventBus name starting with 'aws.' is not valid.'", async () => {
    for (const bad of [`aws.${name("aws")}`, "aws.partner/example.com/bp-x"]) {
      const error = await failure(eb.createEventBus({ Name: bad }));
      expectError(error, AwsInvalidInputError, {
        ...invalid,
        message: "EventBus name starting with 'aws.' is not valid.",
      });
    }
  });

  test("CreateEventBus with the name default is refused with ResourceAlreadyExistsException, as the account's default bus has it", async () => {
    // CreateEventBus refuses the name; nothing changes the default bus.
    const error = await failure(eb.createEventBus({ Name: "default" }));
    expectError(error, AwsAlreadyExistsError, busExists);
  });

  test("names are distinguished by case: a bus whose name differs only in case is another bus", async () => {
    const lower = await bus("case");
    const upper = await bus("case", { Name: lower.Name.toUpperCase() });
    expect(upper.EventBusArn).not.toBe(lower.EventBusArn);
    await sdk.deleteEventBus({ Name: upper.Name });
    expect(await exists(lower.Name)).toBe(true);
    const error = await failure(eb.describeEventBus({ Name: upper.Name }));
    expect(error.code).toBe(busNotFound.code);
  });

  test("a create without Name is sent by the SDK and refused by the service with a ValidationException that the member must not be null", async () => {
    const error = await failure(eb.createEventBus({} as never));
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    });
  });

  test("UpdateEventBus and DeleteEventBus refuse the bus's ARN as Name with a ValidationException of the pattern, and the bus stays", async () => {
    const { Name, EventBusArn } = await bus("arn-name");
    for (const call of [
      eb.updateEventBus({ Name: EventBusArn, Description: "x" }),
      eb.deleteEventBus({ Name: EventBusArn }),
    ]) {
      const error = await failure(call);
      expectError(error, AwsInvalidInputError, {
        ...invalid,
        message:
          "1 validation error detected: Value '{arn}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: [/\\.\\-_A-Za-z0-9]+",
      });
    }
    const read = await eb.describeEventBus({ Name });
    expect(read.Description).toBeUndefined();
  });
});
