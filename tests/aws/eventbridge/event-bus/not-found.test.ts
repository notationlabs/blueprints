import { describe, expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  eb,
  failure,
  name,
  region,
  withoutMetadata,
} from "../helpers.ts";
import { busNotFound } from "./entries.ts";

// A bus that no test creates.
const Name = name("missing");
const arn = async () =>
  `arn:aws:events:${region}:${await accountId()}:event-bus/${Name}`;

describe("aws/eventbridge/event-bus not found", () => {
  test("DescribeEventBus of a bus that doesn't exist is refused with ResourceNotFoundException 'Event bus {Name} does not exist.'", async () => {
    const error = await failure(eb.describeEventBus({ Name }));
    expectError(error, AwsNotFoundError, busNotFound);
    expect(error.message).toBe(`Event bus ${Name} does not exist.`);
  });

  test("UpdateEventBus of a bus that doesn't exist is refused with ResourceNotFoundException 'Event bus {Name} does not exist.'", async () => {
    const error = await failure(eb.updateEventBus({ Name, Description: "x" }));
    expectError(error, AwsNotFoundError, busNotFound);
  });

  test("TagResource of a bus that doesn't exist is refused with ResourceNotFoundException 'Event bus {Name} does not exist.'", async () => {
    const error = await failure(
      eb.tagResource({
        ResourceARN: await arn(),
        Tags: [{ Key: "k", Value: "v" }],
      }),
    );
    expectError(error, AwsNotFoundError, busNotFound);
  });

  test("UntagResource of a bus that doesn't exist is refused with ResourceNotFoundException 'Event bus {Name} does not exist.'", async () => {
    const error = await failure(
      eb.untagResource({ ResourceARN: await arn(), TagKeys: ["k"] }),
    );
    expectError(error, AwsNotFoundError, busNotFound);
  });

  test("ListTagsForResource of a bus that doesn't exist is refused with ResourceNotFoundException 'Event bus {Name} does not exist.'", async () => {
    const error = await failure(
      eb.listTagsForResource({ ResourceARN: await arn() }),
    );
    expectError(error, AwsNotFoundError, busNotFound);
  });

  test("DeleteEventBus of a bus that doesn't exist succeeds", async () => {
    expect(withoutMetadata(await eb.deleteEventBus({ Name }))).toEqual({});
  });

  test("ListEventBuses with a NamePrefix that no bus has answers an empty EventBuses", async () => {
    expect(
      withoutMetadata(await eb.listEventBuses({ NamePrefix: Name })),
    ).toEqual({ EventBuses: [] });
  });
});
