import { afterAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  missingQueue,
  queueName,
  queues,
  region,
  sqs,
} from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

const invalidParameter = {
  kind: "invalid input",
  code: "InvalidParameterValue",
  status: 400,
};

const standardNameMessage =
  "Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length";
const fifoNameMessage =
  "The name of a FIFO queue can only include alphanumeric characters, hyphens, or underscores, must end with .fifo suffix and be 1 to 80 in length.";

/** A unique name of exactly `length` characters, ending with `suffix`. */
function nameOfLength(label: string, length: number, suffix = ""): string {
  const start = `${queueName(label)}-`;
  return start + "a".repeat(length - start.length - suffix.length) + suffix;
}

// Expects that CreateQueue refused the name with InvalidParameterValue and
// this message.
async function expectRefused(
  input: Parameters<typeof sqs.createQueue>[0],
  message: string,
) {
  const error = await failure(sqs.createQueue(input));
  expectError(error, AwsInvalidInputError, invalidParameter);
  expect(error.message).toBe(message);
}

test("a standard queue name of 80 characters is accepted", async () => {
  const name = nameOfLength("len80", 80);
  expect(name).toHaveLength(80);
  const url = await made.create({ QueueName: name });
  expect(url.split("/").at(-1)).toBe(name);
  expect((await sqs.getQueueUrl({ QueueName: name })).QueueUrl).toBe(url);
});

test("a standard queue name of 81 characters is refused with InvalidParameterValue", async () => {
  const name = nameOfLength("len81", 81);
  expect(name).toHaveLength(81);
  await expectRefused({ QueueName: name }, standardNameMessage);
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
});

test("a standard queue name with a space or a dot is refused with InvalidParameterValue", async () => {
  for (const name of [`${queueName("space")} x`, `${queueName("dot")}.x`]) {
    await expectRefused({ QueueName: name }, standardNameMessage);
  }
});

test("a name that ends with .fifo is refused as a standard queue name without FifoQueue true", async () => {
  await expectRefused(
    { QueueName: queueName("fifo-std", true) },
    standardNameMessage,
  );
});

test("an empty queue name is refused with InvalidParameterValue", async () => {
  await expectRefused({ QueueName: "" }, "Queue name cannot be empty");
});

test("CreateQueue without QueueName is refused by SQS, not the SDK, with InvalidParameterValue", async () => {
  const error = await failure(sqs.createQueue({} as never));
  expectError(error, AwsInvalidInputError, invalidParameter);
  expect(error.message).toBe(
    "Value for parameter QueueName is invalid. Reason: Must specify a queue name.",
  );
  // The SDK sent the call: the error is the service's answer, with its
  // HTTP status and request ID.
  const cause = error.cause as {
    name: string;
    $metadata: { httpStatusCode?: number; requestId?: string };
  };
  expect(cause.name).toBe("InvalidParameterValue");
  expect(cause.$metadata.httpStatusCode).toBe(400);
  expect(cause.$metadata.requestId).toEqual(expect.any(String));
});

test("a FIFO queue name of 80 characters, including .fifo, is accepted", async () => {
  const name = nameOfLength("fifo80", 80, ".fifo");
  expect(name).toHaveLength(80);
  const url = await made.create({
    QueueName: name,
    Attributes: { FifoQueue: "true" },
  });
  expect(url.split("/").at(-1)).toBe(name);
});

test("a FIFO queue name of 81 characters, including .fifo, is refused with InvalidParameterValue", async () => {
  const name = nameOfLength("fifo81", 81, ".fifo");
  expect(name).toHaveLength(81);
  await expectRefused(
    { QueueName: name, Attributes: { FifoQueue: "true" } },
    fifoNameMessage,
  );
});

test("queue names are case-sensitive: names that differ only in case are two queues, and GetQueueUrl of a third casing is QueueDoesNotExist", async () => {
  const lower = queueName("case");
  const upper = `BP-${lower.slice(3)}`;
  const lowerUrl = await made.create({ QueueName: lower });
  const upperUrl = await made.create({ QueueName: upper });
  expect(upperUrl).not.toBe(lowerUrl);
  expect(upperUrl.split("/").at(-1)).toBe(upper);

  expect((await sqs.getQueueUrl({ QueueName: lower })).QueueUrl).toBe(lowerUrl);
  expect((await sqs.getQueueUrl({ QueueName: upper })).QueueUrl).toBe(upperUrl);
  const arnOf = async (url: string) =>
    (
      await sqs.getQueueAttributes({
        QueueUrl: url,
        AttributeNames: ["QueueArn"],
      })
    ).Attributes?.QueueArn;
  expect(await arnOf(lowerUrl)).toMatch(
    new RegExp(`^arn:aws:sqs:${region}:\\d+:${lower}$`),
  );
  expect(await arnOf(upperUrl)).toMatch(
    new RegExp(`^arn:aws:sqs:${region}:\\d+:${upper}$`),
  );

  expectError(
    await failure(sqs.getQueueUrl({ QueueName: lower.toUpperCase() })),
    AwsNotFoundError,
    missingQueue,
  );
});
