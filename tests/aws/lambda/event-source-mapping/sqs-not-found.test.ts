import { randomUUID } from "node:crypto";
import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda } from "../helpers.ts";
import { validation } from "./sqs-helpers.ts";

const notFound = {
  code: "ResourceNotFoundException",
  status: 404,
  message: "The resource you requested does not exist.",
};

test("GetEventSourceMapping, UpdateEventSourceMapping and DeleteEventSourceMapping of a UUID that no mapping has answer ResourceNotFoundException", async () => {
  const UUID = randomUUID();
  expectError(
    await failure(lambda.getEventSourceMapping({ UUID })),
    AwsNotFoundError,
    notFound,
  );
  expectError(
    await failure(lambda.updateEventSourceMapping({ UUID, BatchSize: 5 })),
    AwsNotFoundError,
    notFound,
  );
  expectError(
    await failure(lambda.deleteEventSourceMapping({ UUID })),
    AwsNotFoundError,
    notFound,
  );
});

test("GetEventSourceMapping, UpdateEventSourceMapping and DeleteEventSourceMapping of a UUID shorter than 36 characters answer ValidationException", async () => {
  const UUID = "not-a-uuid";
  const short = validation(
    "1 validation error detected: Value 'not-a-uuid' at 'uUID' failed to satisfy constraint: Member must have length greater than or equal to 36",
  );
  expectError(
    await failure(lambda.getEventSourceMapping({ UUID })),
    AwsInvalidInputError,
    short,
  );
  expectError(
    await failure(lambda.updateEventSourceMapping({ UUID, BatchSize: 5 })),
    AwsInvalidInputError,
    short,
  );
  expectError(
    await failure(lambda.deleteEventSourceMapping({ UUID })),
    AwsInvalidInputError,
    short,
  );
});

test("GetEventSourceMapping of 36 characters that aren't a UUID answers ResourceNotFoundException", async () => {
  expectError(
    await failure(lambda.getEventSourceMapping({ UUID: "x".repeat(36) })),
    AwsNotFoundError,
    notFound,
  );
});
