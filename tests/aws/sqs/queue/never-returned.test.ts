import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { queueName, queues, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

test("CreateQueue, GetQueueUrl, GetQueueAttributes, ListQueues and ListQueueTags answer the QueueName only inside the queue's URL and ARN", async () => {
  const QueueName = queueName("never-returned");
  const created = await sqs.createQueue({ QueueName });
  const { QueueUrl } = created;
  made.track(QueueUrl);
  const read = await sqs.getQueueAttributes({
    QueueUrl,
    AttributeNames: ["All"],
  });
  expect(read.Attributes?.QueueArn).toMatch(new RegExp(`:${QueueName}$`));
  expect(QueueUrl).toMatch(new RegExp(`/${QueueName}$`));
  expectLeftOut(
    {
      CreateQueue: created,
      GetQueueUrl: await sqs.getQueueUrl({ QueueName }),
      GetQueueAttributes: read,
      ListQueueTags: await sqs.listQueueTags({ QueueUrl }),
      ListQueues: await sqs.listQueues({ QueueNamePrefix: QueueName }),
    },
    { QueueName },
  );
});
