import { afterAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import { attributes, failure, queueName, queues, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

const highThroughput = {
  DeduplicationScope: "messageGroup",
  FifoThroughputLimit: "perMessageGroupId",
} as const;

const perMessageGroupNeedsScope = {
  kind: "invalid input",
  code: "InvalidAttributeValue",
  status: 400,
  message:
    "Invalid value for the parameter FifoThroughputLimit. Reason: To set FifoThroughputLimit to perMessageGroupId, the DeduplicationScope must be messageGroup.",
};

async function createHighThroughput(label: string) {
  const url = await made.create({
    QueueName: queueName(label, true),
    Attributes: { FifoQueue: "true", ...highThroughput },
  });
  expect(await settings(url)).toEqual(highThroughput);
  return url;
}

/** The queue's scope and limit, as GetQueueAttributes returns them. */
async function settings(url: string) {
  const { DeduplicationScope, FifoThroughputLimit } = await attributes(url);
  return { DeduplicationScope, FifoThroughputLimit };
}

// The update's readLag is 0 seconds, so each read follows its call at once.
test("from high throughput, SetQueueAttributes accepts DeduplicationScope queue with FifoThroughputLimit perQueue in one call, FifoThroughputLimit perQueue alone, and then DeduplicationScope queue alone, and refuses DeduplicationScope queue alone or with FifoThroughputLimit perMessageGroupId", async () => {
  // Both in one call.
  const together = await createHighThroughput("reset-both");
  await sqs.setQueueAttributes({
    QueueUrl: together,
    Attributes: {
      DeduplicationScope: "queue",
      FifoThroughputLimit: "perQueue",
    },
  });
  expect(await settings(together)).toEqual({
    DeduplicationScope: "queue",
    FifoThroughputLimit: "perQueue",
  });

  // The limit first, then the scope.
  const limitFirst = await createHighThroughput("reset-limit-first");
  await sqs.setQueueAttributes({
    QueueUrl: limitFirst,
    Attributes: { FifoThroughputLimit: "perQueue" },
  });
  expect(await settings(limitFirst)).toEqual({
    DeduplicationScope: "messageGroup",
    FifoThroughputLimit: "perQueue",
  });
  await sqs.setQueueAttributes({
    QueueUrl: limitFirst,
    Attributes: { DeduplicationScope: "queue" },
  });
  expect(await settings(limitFirst)).toEqual({
    DeduplicationScope: "queue",
    FifoThroughputLimit: "perQueue",
  });

  // The scope first: refused while the limit is perMessageGroupId, with the
  // message about FifoThroughputLimit, and it changes nothing.
  const scopeFirst = await createHighThroughput("reset-scope-first");
  const error = await failure(
    sqs.setQueueAttributes({
      QueueUrl: scopeFirst,
      Attributes: { DeduplicationScope: "queue" },
    }),
  );
  expectError(error, AwsInvalidInputError, perMessageGroupNeedsScope);
  expect(await settings(scopeFirst)).toEqual(highThroughput);
  // So is the scope sent with the limit at perMessageGroupId.
  const withLimit = await failure(
    sqs.setQueueAttributes({
      QueueUrl: scopeFirst,
      Attributes: {
        DeduplicationScope: "queue",
        FifoThroughputLimit: "perMessageGroupId",
      },
    }),
  );
  expectError(withLimit, AwsInvalidInputError, perMessageGroupNeedsScope);
  expect(await settings(scopeFirst)).toEqual(highThroughput);
  // The limit alone is then accepted, and the scope after it.
  await sqs.setQueueAttributes({
    QueueUrl: scopeFirst,
    Attributes: { FifoThroughputLimit: "perQueue" },
  });
  expect(await settings(scopeFirst)).toEqual({
    DeduplicationScope: "messageGroup",
    FifoThroughputLimit: "perQueue",
  });
  await sqs.setQueueAttributes({
    QueueUrl: scopeFirst,
    Attributes: { DeduplicationScope: "queue" },
  });
  expect(await settings(scopeFirst)).toEqual({
    DeduplicationScope: "queue",
    FifoThroughputLimit: "perQueue",
  });
});
