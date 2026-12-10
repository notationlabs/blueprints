import { describe, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name } from "../helpers.ts";
import { invalid, sourceNotFound } from "./entries.ts";

const bus = buses();

describe("aws/eventbridge/event-bus EventSourceName", () => {
  test("CreateEventBus with an EventSourceName that no partner event source has is refused with ResourceNotFoundException 'Event source {EventSourceName} does not exist.'", async () => {
    const source = `aws.partner/example.com/${name("source")}`;
    bus.track(source);
    const error = await failure(
      eb.createEventBus({ Name: source, EventSourceName: source }),
    );
    expectError(error, AwsInvalidInputError, sourceNotFound);
  });

  test("CreateEventBus with an EventSourceName that isn't the Name is refused with ValidationException 'Event bus name must match event source name.'", async () => {
    const Name = name("mismatch");
    bus.track(Name);
    const error = await failure(
      eb.createEventBus({
        Name,
        EventSourceName: "aws.partner/example.com/bp-source",
      }),
    );
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message: "Event bus name must match event source name.",
    });
  });

  test("an EventSourceName that doesn't match aws.partner/{partner}/{name} is refused with a ValidationException of the pattern", async () => {
    const Name = name("source-pattern");
    bus.track(Name);
    const error = await failure(
      eb.createEventBus({ Name, EventSourceName: "not-a-source" }),
    );
    expectError(error, AwsInvalidInputError, {
      ...invalid,
      message:
        "1 validation error detected: Value 'not-a-source' at 'eventSourceName' failed to satisfy constraint: Member must satisfy regular expression pattern: aws\\.partner(/[\\.\\-_A-Za-z0-9]+){2,}",
    });
  });
});
