import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { attributes, queueName, queues, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

test("QueueUrl, QueueArn and CreatedTimestamp stay the same when SetQueueAttributes, TagQueue and UntagQueue change the queue", async () => {
  const QueueName = queueName("immutable");
  const QueueUrl = await made.create({ QueueName });
  const { QueueArn, CreatedTimestamp } = await attributes(QueueUrl);
  expect(QueueArn!.endsWith(`:${QueueName}`)).toBe(true);
  const expectSame = async (changed: Record<string, string>) => {
    expect((await sqs.getQueueUrl({ QueueName })).QueueUrl).toBe(QueueUrl);
    expect(await attributes(QueueUrl)).toMatchObject({
      QueueArn,
      CreatedTimestamp,
      ...changed,
    });
  };
  // The timestamps are in whole seconds.
  await sleep(1100);

  const Attributes = {
    DelaySeconds: "3",
    MaximumMessageSize: "2048",
    MessageRetentionPeriod: "120",
    ReceiveMessageWaitTimeSeconds: "10",
    VisibilityTimeout: "45",
  };
  await sqs.setQueueAttributes({ QueueUrl, Attributes });
  await expectSame(Attributes);
  await sqs.setQueueAttributes({
    QueueUrl,
    Attributes: { SqsManagedSseEnabled: "false" },
  });
  await expectSame({ SqsManagedSseEnabled: "false" });
  await sqs.tagQueue({ QueueUrl, Tags: { a: "1" } });
  await expectSame(Attributes);
  await sqs.untagQueue({ QueueUrl, TagKeys: ["a"] });
  await expectSame(Attributes);
});
