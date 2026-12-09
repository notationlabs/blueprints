import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  AwsNotFoundError,
  AwsUnavailableError,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  attributes,
  failure,
  missingQueue,
  queueName,
  queues,
  sqs,
} from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

const deletedRecently = {
  kind: "retry",
  code: "QueueDeletedRecently",
  status: 400,
  message:
    "You must wait 60 seconds after deleting a queue before you can create another with the same name.",
};

test("a deleted queue is QueueDoesNotExist to GetQueueAttributes and GetQueueUrl at once", async () => {
  const name = queueName("delete");
  const url = await made.create({ QueueName: name });
  await sqs.deleteQueue({ QueueUrl: url });

  expectError(
    await failure(
      sqs.getQueueAttributes({ QueueUrl: url, AttributeNames: ["All"] }),
    ),
    AwsNotFoundError,
    missingQueue,
  );
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
});

test("ListQueues can still list a queue for some seconds after DeleteQueue, though GetQueueUrl already refuses it", async () => {
  // Three queues, so that one run sees the lag more than once.
  const names = [1, 2, 3].map(() => queueName("delete-list"));
  const urls = await Promise.all(
    names.map((QueueName) => made.create({ QueueName })),
  );
  const lags = await Promise.all(
    names.map(async (name, i) => {
      for (const start = Date.now(); ;) {
        const { QueueUrls } = await sqs.listQueues({ QueueNamePrefix: name });
        if (QueueUrls?.includes(urls[i]!)) break;
        if (Date.now() - start > 120_000) throw new Error("never listed");
        await sleep(250);
      }
      await sqs.deleteQueue({ QueueUrl: urls[i]! });
      const deleted = Date.now();
      let listedAfterDelete = 0;
      for (;;) {
        const response = await sqs.listQueues({ QueueNamePrefix: name });
        if (!response.QueueUrls) break;
        expect(response.QueueUrls).toEqual([urls[i]]);
        if (listedAfterDelete++ === 0) {
          expectError(
            await failure(sqs.getQueueUrl({ QueueName: name })),
            AwsNotFoundError,
            missingQueue,
          );
        }
        if (Date.now() - deleted > 180_000) throw new Error("still listed");
        await sleep(250);
      }
      return { lag: Date.now() - deleted, listedAfterDelete };
    }),
  );
  console.log("ListQueues stopped listing the deleted queues after", lags);
  // At least one was still listed after its delete.
  expect(lags.some(({ listedAfterDelete }) => listedAfterDelete > 0)).toBe(
    true,
  );
  // Each is gone from the list in the end.
  for (const { lag } of lags) expect(lag).toBeLessThan(180_000);
}, 300_000);

test("deleting a queue that was already deleted is refused with QueueDoesNotExist", async () => {
  const url = await made.create({ QueueName: queueName("delete-twice") });
  await sqs.deleteQueue({ QueueUrl: url });
  expectError(
    await failure(sqs.deleteQueue({ QueueUrl: url })),
    AwsNotFoundError,
    missingQueue,
  );
});

test("creating a queue of a deleted queue's name is refused with QueueDeletedRecently, which creates nothing, until about 60 s after the delete, and then makes a queue with the default attributes and no tags", async () => {
  const name = queueName("delete-reuse");
  const url = await made.create({
    QueueName: name,
    Attributes: { VisibilityTimeout: "45", DelaySeconds: "5" },
    tags: { old: "yes" },
  });
  const old = await attributes(url);
  expect(old).toMatchObject({ VisibilityTimeout: "45", DelaySeconds: "5" });

  await sqs.deleteQueue({ QueueUrl: url });
  const deleted = Date.now();

  expectError(
    await failure(sqs.createQueue({ QueueName: name })),
    AwsUnavailableError,
    deletedRecently,
  );
  // The refused call made no queue.
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );

  // Retries every 5 s until SQS accepts the name again.
  let recreated: string | undefined;
  let refusals = 1;
  while (!recreated) {
    await sleep(5000);
    try {
      recreated = (await sqs.createQueue({ QueueName: name })).QueueUrl;
    } catch (error) {
      expectError(error, AwsUnavailableError, deletedRecently);
      refusals++;
    }
  }
  const waited = Date.now() - deleted;
  console.log(
    `QueueDeletedRecently ${refusals} times; created again ${waited} ms after the delete`,
  );
  expect(waited).toBeGreaterThanOrEqual(55_000);
  expect(waited).toBeLessThan(180_000);

  expect(recreated).toBe(url);
  const read = await attributes(recreated);
  expect(read).toMatchObject({
    VisibilityTimeout: "30",
    DelaySeconds: "0",
    QueueArn: old.QueueArn,
  });
  expect(Number(read.CreatedTimestamp)).toBeGreaterThan(
    Number(old.CreatedTimestamp),
  );
  // ListQueueTags leaves Tags out for a queue without tags.
  expect(await sqs.listQueueTags({ QueueUrl: recreated })).not.toHaveProperty(
    "Tags",
  );
}, 300_000);
