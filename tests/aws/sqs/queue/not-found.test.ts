import { afterAll, expect, test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  missingQueue,
  queueName,
  queues,
  sqs,
  urlOfName,
} from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

test("every call on the URL of a queue that never existed is refused with QueueDoesNotExist", async () => {
  // A real queue gives the account's URL; the missing queue has a name
  // that was never created.
  const existing = await made.create({ QueueName: queueName("nf-anchor") });
  const name = queueName("never");
  const url = urlOfName(existing, name);

  const calls: [string, () => Promise<unknown>][] = [
    [
      "GetQueueAttributes",
      () => sqs.getQueueAttributes({ QueueUrl: url, AttributeNames: ["All"] }),
    ],
    [
      "SetQueueAttributes",
      () =>
        sqs.setQueueAttributes({
          QueueUrl: url,
          Attributes: { VisibilityTimeout: "5" },
        }),
    ],
    ["DeleteQueue", () => sqs.deleteQueue({ QueueUrl: url })],
    ["TagQueue", () => sqs.tagQueue({ QueueUrl: url, Tags: { a: "1" } })],
    ["UntagQueue", () => sqs.untagQueue({ QueueUrl: url, TagKeys: ["a"] })],
    ["ListQueueTags", () => sqs.listQueueTags({ QueueUrl: url })],
  ];
  for (const [call, send] of calls) {
    const error = await failure(send());
    expect(error.code, call).toBe("QueueDoesNotExist");
    expectError(error, AwsNotFoundError, missingQueue);
  }

  // None of the calls made the queue.
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
});

test("GetQueueUrl of a name that no queue has is refused with QueueDoesNotExist", async () => {
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: queueName("never-url") })),
    AwsNotFoundError,
    missingQueue,
  );
});

test("ListQueues with a prefix that matches no queue leaves QueueUrls out, rather than returning []", async () => {
  const response = await sqs.listQueues({
    QueueNamePrefix: queueName("nothing"),
  });
  expect(response).not.toHaveProperty("QueueUrls");
  expect(response).not.toHaveProperty("NextToken");
});
