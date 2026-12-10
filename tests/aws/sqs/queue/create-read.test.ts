import { afterAll, expect, test } from "vitest";
import { attributes, queueName, queues, region, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

test("a standard queue created with only a name can be read at once, with the default attributes and no FIFO, policy, redrive or KMS attributes", async () => {
  const name = queueName("create-read");
  const url = await made.create({ QueueName: name });
  const read = await attributes(url);
  const account = url.split("/").at(-2);
  expect(url).toBe(`https://sqs.${region}.amazonaws.com/${account}/${name}`);
  expect(read).toEqual({
    QueueArn: `arn:aws:sqs:${region}:${account}:${name}`,
    ApproximateNumberOfMessages: "0",
    ApproximateNumberOfMessagesNotVisible: "0",
    ApproximateNumberOfMessagesDelayed: "0",
    CreatedTimestamp: expect.stringMatching(/^\d+$/),
    LastModifiedTimestamp: read.CreatedTimestamp,
    VisibilityTimeout: "30",
    MaximumMessageSize: "1048576",
    MessageRetentionPeriod: "345600",
    DelaySeconds: "0",
    ReceiveMessageWaitTimeSeconds: "0",
    SqsManagedSseEnabled: "true",
  });
  const now = Date.now() / 1000;
  expect(Math.abs(Number(read.CreatedTimestamp) - now)).toBeLessThan(60);
});

test("GetQueueAttributes without AttributeNames returns no attributes", async () => {
  const url = await made.create({ QueueName: queueName("no-names") });
  const response = await sqs.getQueueAttributes({ QueueUrl: url });
  expect(response.Attributes).toBeUndefined();
});

test("GetQueueAttributes returns only the attributes named in AttributeNames", async () => {
  const url = await made.create({ QueueName: queueName("some-names") });
  const { Attributes } = await sqs.getQueueAttributes({
    QueueUrl: url,
    AttributeNames: ["VisibilityTimeout", "QueueArn"],
  });
  expect(Object.keys(Attributes ?? {}).sort()).toEqual([
    "QueueArn",
    "VisibilityTimeout",
  ]);
});

test("CreateQueue returns the URL that GetQueueUrl returns for the name", async () => {
  const name = queueName("get-url");
  const url = await made.create({ QueueName: name });
  const { QueueUrl } = await sqs.getQueueUrl({ QueueName: name });
  expect(QueueUrl).toBe(url);
});

test("a queue created with every standard attribute reads back each value as given", async () => {
  const url = await made.create({
    QueueName: queueName("all-attrs"),
    Attributes: {
      DelaySeconds: "5",
      MaximumMessageSize: "2048",
      MessageRetentionPeriod: "120",
      ReceiveMessageWaitTimeSeconds: "10",
      VisibilityTimeout: "45",
    },
  });
  const read = await attributes(url);
  expect(read).toMatchObject({
    DelaySeconds: "5",
    MaximumMessageSize: "2048",
    MessageRetentionPeriod: "120",
    ReceiveMessageWaitTimeSeconds: "10",
    VisibilityTimeout: "45",
  });
});
