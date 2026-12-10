import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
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

function invalidValue(attribute: string) {
  return {
    kind: "invalid input",
    code: "InvalidAttributeValue",
    status: 400,
    message: `Invalid value for the parameter ${attribute}.`,
  };
}

function unknownName(attribute: string) {
  return {
    kind: "invalid input",
    code: "InvalidAttributeName",
    status: 400,
    message: `Unknown Attribute ${attribute}.`,
  };
}

// Asserts that no queue of this name exists.
async function expectNoQueue(name: string) {
  const error = await failure(sqs.getQueueUrl({ QueueName: name }));
  expectError(error, AwsNotFoundError, missingQueue);
}

// Sets the attribute to min, max, then min again, so each set changes the
// value whatever the default is, and reads it back after each set. Then
// sends min - 1, max + 1 and two values that aren't integers.
async function acceptsRange(attribute: string, min: number, max: number) {
  const url = await made.create({ QueueName: queueName("range") });
  for (const value of [min, max, min]) {
    await sqs.setQueueAttributes({
      QueueUrl: url,
      Attributes: { [attribute]: String(value) },
    });
    expect((await attributes(url))[attribute]).toBe(String(value));
  }
  for (const value of [String(min - 1), String(max + 1), "abc", "1.5"]) {
    const error = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [attribute]: value },
      }),
    );
    expectError(error, AwsInvalidInputError, invalidValue(attribute));
  }
  expect((await attributes(url))[attribute]).toBe(String(min));
}

async function createRefusesOutOfRange(
  attribute: string,
  min: number,
  max: number,
) {
  for (const value of [min - 1, max + 1]) {
    const name = queueName("range-create");
    const error = await failure(
      sqs.createQueue({
        QueueName: name,
        Attributes: { [attribute]: String(value) },
      }),
    );
    expectError(error, AwsInvalidInputError, invalidValue(attribute));
    await expectNoQueue(name);
  }
}

test("SetQueueAttributes accepts DelaySeconds 0 and 900, shown by GetQueueAttributes at once, and refuses -1, 901, abc and 1.5 with InvalidAttributeValue, keeping the value", async () => {
  await acceptsRange("DelaySeconds", 0, 900);
});

test("SetQueueAttributes accepts MaximumMessageSize 1024 and 1048576, shown by GetQueueAttributes at once, and refuses 1023, 1048577, abc and 1.5 with InvalidAttributeValue, keeping the value", async () => {
  await acceptsRange("MaximumMessageSize", 1024, 1048576);
});

test("SetQueueAttributes accepts MessageRetentionPeriod 60 and 1209600, shown by GetQueueAttributes at once, and refuses 59, 1209601, abc and 1.5 with InvalidAttributeValue, keeping the value", async () => {
  await acceptsRange("MessageRetentionPeriod", 60, 1209600);
});

test("SetQueueAttributes accepts ReceiveMessageWaitTimeSeconds 0 and 20, shown by GetQueueAttributes at once, and refuses -1, 21, abc and 1.5 with InvalidAttributeValue, keeping the value", async () => {
  await acceptsRange("ReceiveMessageWaitTimeSeconds", 0, 20);
});

test("SetQueueAttributes accepts VisibilityTimeout 0 and 43200, shown by GetQueueAttributes at once, and refuses -1, 43201, abc and 1.5 with InvalidAttributeValue, keeping the value", async () => {
  await acceptsRange("VisibilityTimeout", 0, 43200);
});

test("CreateQueue refuses DelaySeconds -1 and 901 with InvalidAttributeValue, and creates no queue", async () => {
  await createRefusesOutOfRange("DelaySeconds", 0, 900);
});

test("CreateQueue refuses MaximumMessageSize 1023 and 1048577 with InvalidAttributeValue, and creates no queue", async () => {
  await createRefusesOutOfRange("MaximumMessageSize", 1024, 1048576);
});

test("CreateQueue refuses MessageRetentionPeriod 59 and 1209601 with InvalidAttributeValue, and creates no queue", async () => {
  await createRefusesOutOfRange("MessageRetentionPeriod", 60, 1209600);
});

test("CreateQueue refuses ReceiveMessageWaitTimeSeconds -1 and 21 with InvalidAttributeValue, and creates no queue", async () => {
  await createRefusesOutOfRange("ReceiveMessageWaitTimeSeconds", 0, 20);
});

test("CreateQueue refuses VisibilityTimeout -1 and 43201 with InvalidAttributeValue, and creates no queue", async () => {
  await createRefusesOutOfRange("VisibilityTimeout", 0, 43200);
});

test("SetQueueAttributes keeps the attributes that the request leaves out", async () => {
  const given = {
    DelaySeconds: "5",
    MaximumMessageSize: "2048",
    MessageRetentionPeriod: "120",
    ReceiveMessageWaitTimeSeconds: "10",
    VisibilityTimeout: "45",
  };
  const url = await made.create({
    QueueName: queueName("keep"),
    Attributes: given,
  });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { VisibilityTimeout: "60" },
  });
  expect(await attributes(url)).toMatchObject({
    ...given,
    VisibilityTimeout: "60",
  });
});

test("SetQueueAttributes changes LastModifiedTimestamp, in seconds, and not CreatedTimestamp", async () => {
  const url = await made.create({ QueueName: queueName("modified") });
  const before = await attributes(url);
  expect(before.LastModifiedTimestamp).toBe(before.CreatedTimestamp);
  // The timestamps are in whole seconds.
  await sleep(1100);
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { DelaySeconds: "3" },
  });
  const after = await attributes(url);
  expect(after.CreatedTimestamp).toBe(before.CreatedTimestamp);
  expect(Number(after.LastModifiedTimestamp)).toBeGreaterThan(
    Number(before.LastModifiedTimestamp),
  );
});

test("a SetQueueAttributes with one valid and one invalid value is refused and applies neither", async () => {
  const url = await made.create({ QueueName: queueName("atomic") });
  const error = await failure(
    sqs.setQueueAttributes({
      QueueUrl: url,
      Attributes: { DelaySeconds: "7", VisibilityTimeout: "43201" },
    }),
  );
  expectError(error, AwsInvalidInputError, {
    ...invalidValue("VisibilityTimeout"),
    callMayHaveApplied: false,
  });
  expect(await attributes(url)).toMatchObject({
    DelaySeconds: "0",
    VisibilityTimeout: "30",
  });
});

const refusedNames = [
  "Foo",
  "QueueArn",
  "CreatedTimestamp",
  "ApproximateNumberOfMessages",
];

test('SetQueueAttributes refuses an unknown attribute name and an output attribute with InvalidAttributeName "Unknown Attribute <name>."', async () => {
  const url = await made.create({ QueueName: queueName("set-names") });
  const before = await attributes(url);
  for (const name of refusedNames) {
    const error = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [name]: "1" } as never,
      }),
    );
    expectError(error, AwsInvalidInputError, unknownName(name));
  }
  expect(await attributes(url)).toEqual(before);
});

test('CreateQueue refuses an unknown attribute name and an output attribute with InvalidAttributeName "Unknown Attribute <name>.", and creates no queue', async () => {
  for (const attribute of refusedNames) {
    const name = queueName("create-names");
    const error = await failure(
      sqs.createQueue({
        QueueName: name,
        Attributes: { [attribute]: "1" } as never,
      }),
    );
    expectError(error, AwsInvalidInputError, unknownName(attribute));
    await expectNoQueue(name);
  }
});

test("GetQueueAttributes refuses an unknown name in AttributeNames, alone or beside a known name, with InvalidAttributeName", async () => {
  const url = await made.create({ QueueName: queueName("get-names") });
  for (const names of [["Foo"], ["VisibilityTimeout", "Foo"]]) {
    const error = await failure(
      sqs.getQueueAttributes({
        QueueUrl: url,
        AttributeNames: names as never,
      }),
    );
    expectError(error, AwsInvalidInputError, unknownName("Foo"));
  }
});

test("SetQueueAttributes with empty Attributes, or without Attributes, is refused with MissingParameter", async () => {
  const url = await made.create({ QueueName: queueName("set-empty") });
  for (const input of [{ QueueUrl: url, Attributes: {} }, { QueueUrl: url }]) {
    const error = await failure(sqs.setQueueAttributes(input as never));
    expectError(error, AwsInvalidInputError, {
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter Attribute.Name.",
    });
  }
});

test("an integer value with leading zeros or a plus sign is accepted and reads back without them; a space, exponent or decimal point is refused", async () => {
  const url = await made.create({ QueueName: queueName("normalise") });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { VisibilityTimeout: "045", DelaySeconds: "+7" },
  });
  expect(await attributes(url)).toMatchObject({
    VisibilityTimeout: "45",
    DelaySeconds: "7",
  });
  for (const [attribute, value] of [
    ["MaximumMessageSize", " 2048"],
    ["MessageRetentionPeriod", "1e2"],
    ["DelaySeconds", "5.0"],
  ]) {
    const error = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [attribute]: value },
      }),
    );
    expectError(error, AwsInvalidInputError, invalidValue(attribute));
  }
});

// A value in range for each integer attribute, as an integer and with an
// exponent, and a value with a sign and one with a leading zero that read
// back as the integer.
const integerForms = [
  {
    attribute: "DelaySeconds",
    exponent: "1e2",
    plus: "+7",
    zero: "07",
    value: "7",
  },
  {
    attribute: "MaximumMessageSize",
    exponent: "2e3",
    plus: "+2048",
    zero: "02048",
    value: "2048",
  },
  {
    attribute: "MessageRetentionPeriod",
    exponent: "1e2",
    plus: "+120",
    zero: "0120",
    value: "120",
  },
  {
    attribute: "ReceiveMessageWaitTimeSeconds",
    exponent: "1e1",
    plus: "+5",
    zero: "05",
    value: "5",
  },
  {
    attribute: "VisibilityTimeout",
    exponent: "1e2",
    plus: "+45",
    zero: "045",
    value: "45",
  },
];

test("each integer attribute reads a leading plus sign or zero as the integer, and SetQueueAttributes and CreateQueue refuse an empty string, an exponent and text with InvalidAttributeValue", async () => {
  const url = await made.create({ QueueName: queueName("int-forms") });
  for (const { attribute, exponent, plus, zero, value } of integerForms) {
    for (const sent of [plus, zero]) {
      await sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [attribute]: sent },
      });
      expect((await attributes(url))[attribute]).toBe(value);
    }
    for (const sent of ["", exponent, "abc", "1.5"]) {
      expectError(
        await failure(
          sqs.setQueueAttributes({
            QueueUrl: url,
            Attributes: { [attribute]: sent },
          }),
        ),
        AwsInvalidInputError,
        invalidValue(attribute),
      );
      const name = queueName("int-forms-create");
      expectError(
        await failure(
          sqs.createQueue({
            QueueName: name,
            Attributes: { [attribute]: sent },
          }),
        ),
        AwsInvalidInputError,
        invalidValue(attribute),
      );
      await expectNoQueue(name);
    }
    expect((await attributes(url))[attribute]).toBe(value);
  }
});
