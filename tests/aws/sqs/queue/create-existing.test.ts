import { afterAll, expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import { attributes, failure, queueName, queues, sqs } from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

const nameExists = {
  kind: "already exists",
  code: "QueueNameExists",
  status: 400,
  message:
    "A queue already exists with the same name and a different value for {difference}",
};

// The attributes that a refused or accepted CreateQueue must leave as they
// were. The approximate message counts are left out, as nothing sends
// messages here.
async function settings(url: string) {
  const { ApproximateNumberOfMessages, ...rest } = await attributes(url);
  return rest;
}

test("CreateQueue with the name of an existing queue and no attributes, or an attribute at the queue's value, returns the same URL and changes nothing", async () => {
  const name = queueName("exists-same");
  const url = await made.create({ QueueName: name });
  const before = await settings(url);

  expect((await sqs.createQueue({ QueueName: name })).QueueUrl).toBe(url);
  expect(
    (
      await sqs.createQueue({
        QueueName: name,
        Attributes: { VisibilityTimeout: "30" },
      })
    ).QueueUrl,
  ).toBe(url);

  expect(await settings(url)).toEqual(before);
});

test("CreateQueue with the name of an existing queue and a different attribute value is refused with QueueNameExists naming the attribute, and the queue is unchanged", async () => {
  const name = queueName("exists-diff");
  const url = await made.create({ QueueName: name });
  const before = await settings(url);

  const error = await failure(
    sqs.createQueue({
      QueueName: name,
      Attributes: { VisibilityTimeout: "31" },
    }),
  );
  expectError(error, AwsAlreadyExistsError, nameExists);
  expect(error.message).toBe(
    "A queue already exists with the same name and a different value for attribute VisibilityTimeout",
  );

  expect(await settings(url)).toEqual(before);
  expect(before.VisibilityTimeout).toBe("30");
});

test("CreateQueue compares only the attributes it is given with the queue's current values, not with the defaults", async () => {
  const name = queueName("exists-current");
  const url = await made.create({ QueueName: name });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { VisibilityTimeout: "60" },
  });

  // No attributes: accepted, though the queue no longer has the default.
  expect((await sqs.createQueue({ QueueName: name })).QueueUrl).toBe(url);
  // The current value: accepted.
  expect(
    (
      await sqs.createQueue({
        QueueName: name,
        Attributes: { VisibilityTimeout: "60" },
      })
    ).QueueUrl,
  ).toBe(url);
  // The default, which the queue no longer has: refused.
  const error = await failure(
    sqs.createQueue({
      QueueName: name,
      Attributes: { VisibilityTimeout: "30" },
    }),
  );
  expectError(error, AwsAlreadyExistsError, nameExists);
  expect(error.message).toBe(
    "A queue already exists with the same name and a different value for attribute VisibilityTimeout",
  );
  expect((await attributes(url)).VisibilityTimeout).toBe("60");
});

test("CreateQueue with the name of a queue that has no tags, and tags, is refused with QueueNameExists for tags, and the queue still has no tags", async () => {
  const name = queueName("exists-untagged");
  const url = await made.create({ QueueName: name });

  const error = await failure(
    sqs.createQueue({ QueueName: name, tags: { a: "1" } }),
  );
  expectError(error, AwsAlreadyExistsError, nameExists);
  // The message ends with a space after "tags".
  expect(error.message).toBe(
    "A queue already exists with the same name and a different value for tags ",
  );

  // ListQueueTags leaves Tags out for a queue without tags.
  expect(await sqs.listQueueTags({ QueueUrl: url })).not.toHaveProperty("Tags");
});

test("CreateQueue with the name of a tagged queue and a tag of a different value, or a tag the queue lacks, is refused with QueueNameExists for tags, and the tags are unchanged", async () => {
  const name = queueName("exists-tags");
  const url = await made.create({ QueueName: name, tags: { a: "1" } });

  const tagSets: Record<string, string>[] = [
    { a: "2" },
    { a: "1", b: "2" },
    { b: "2" },
  ];
  for (const tags of tagSets) {
    const error = await failure(sqs.createQueue({ QueueName: name, tags }));
    expectError(error, AwsAlreadyExistsError, nameExists);
    expect(error.message).toBe(
      "A queue already exists with the same name and a different value for tags ",
    );
  }

  expect((await sqs.listQueueTags({ QueueUrl: url })).Tags).toEqual({
    a: "1",
  });
});

test("CreateQueue with the name of a tagged queue is accepted with the same tags, a subset of them, or none, and the tags are unchanged", async () => {
  const name = queueName("exists-subset");
  const url = await made.create({ QueueName: name, tags: { a: "1", b: "2" } });

  const tagSets: (Record<string, string> | undefined)[] = [
    { a: "1", b: "2" },
    { b: "2", a: "1" },
    { a: "1" },
    {},
    undefined,
  ];
  for (const tags of tagSets) {
    expect((await sqs.createQueue({ QueueName: name, tags })).QueueUrl).toBe(
      url,
    );
  }

  expect((await sqs.listQueueTags({ QueueUrl: url })).Tags).toEqual({
    a: "1",
    b: "2",
  });
});

test("when both an attribute and the tags differ, QueueNameExists names the attribute", async () => {
  const name = queueName("exists-both");
  await made.create({ QueueName: name });
  const error = await failure(
    sqs.createQueue({
      QueueName: name,
      Attributes: { VisibilityTimeout: "31" },
      tags: { z: "1" },
    }),
  );
  expectError(error, AwsAlreadyExistsError, nameExists);
  expect(error.message).toBe(
    "A queue already exists with the same name and a different value for attribute VisibilityTimeout",
  );
});
