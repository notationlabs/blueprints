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

const fifoAttributes = [
  "FifoQueue",
  "ContentBasedDeduplication",
  "DeduplicationScope",
  "FifoThroughputLimit",
];

async function createFifo(label: string, extra: Record<string, string> = {}) {
  return made.create({
    QueueName: queueName(label, true),
    Attributes: { FifoQueue: "true", ...extra },
  } as never);
}

/** The three FIFO settings of the queue, as GetQueueAttributes returns them. */
async function fifoSettings(url: string) {
  const read = await attributes(url);
  return {
    ContentBasedDeduplication: read.ContentBasedDeduplication,
    DeduplicationScope: read.DeduplicationScope,
    FifoThroughputLimit: read.FifoThroughputLimit,
  };
}

async function expectNoQueue(name: string) {
  const error = await failure(sqs.getQueueUrl({ QueueName: name }));
  expectError(error, AwsNotFoundError, missingQueue);
}

function invalid(code: string, message: string) {
  return { kind: "invalid input", code, status: 400, message };
}

const unknownAttribute = (name: string) =>
  invalid("InvalidAttributeName", `Unknown Attribute ${name}.`);
const onlyWhenFifo = (name: string) =>
  invalid(
    "InvalidAttributeName",
    `You can specify the ${name} only when FifoQueue is set to true.`,
  );
// What a standard queue answers for each FIFO-only attribute, in
// CreateQueue and SetQueueAttributes.
const refusedOnStandard: Record<string, ReturnType<typeof invalid>> = {
  ContentBasedDeduplication: unknownAttribute("ContentBasedDeduplication"),
  DeduplicationScope: onlyWhenFifo("DeduplicationScope"),
  FifoThroughputLimit: onlyWhenFifo("FifoThroughputLimit"),
};
const standardValues: Record<string, string> = {
  ContentBasedDeduplication: "false",
  DeduplicationScope: "queue",
  FifoThroughputLimit: "perQueue",
};

const perMessageGroupNeedsScope = invalid(
  "InvalidAttributeValue",
  "Invalid value for the parameter FifoThroughputLimit. Reason: To set FifoThroughputLimit to perMessageGroupId, the DeduplicationScope must be messageGroup.",
);
const highThroughput = {
  DeduplicationScope: "messageGroup",
  FifoThroughputLimit: "perMessageGroupId",
} as const;

test("a FIFO queue reads back FifoQueue true, ContentBasedDeduplication false, DeduplicationScope queue and FifoThroughputLimit perQueue", async () => {
  const url = await createFifo("defaults");
  expect(url).toMatch(/\.fifo$/);
  expect(await attributes(url)).toMatchObject({
    FifoQueue: "true",
    ContentBasedDeduplication: "false",
    DeduplicationScope: "queue",
    FifoThroughputLimit: "perQueue",
  });
});

test("a standard queue's GetQueueAttributes All leaves out FifoQueue and the three FIFO attributes, and naming any of them is refused with InvalidAttributeName", async () => {
  const url = await made.create({ QueueName: queueName("std-fifo-attrs") });
  const read = await attributes(url);
  for (const name of fifoAttributes) expect(read).not.toHaveProperty(name);
  const expected: Record<string, ReturnType<typeof invalid>> = {
    FifoQueue: unknownAttribute("FifoQueue"),
    ContentBasedDeduplication: unknownAttribute("ContentBasedDeduplication"),
    DeduplicationScope: invalid(
      "InvalidAttributeName",
      "The request includes the DeduplicationScope attribute, which is only valid for FIFO queues.",
    ),
    FifoThroughputLimit: invalid(
      "InvalidAttributeName",
      "The request includes the FifoThroughputLimit attribute, which is only valid for FIFO queues.",
    ),
  };
  for (const name of fifoAttributes) {
    const error = await failure(
      sqs.getQueueAttributes({
        QueueUrl: url,
        AttributeNames: [name] as never,
      }),
    );
    expectError(error, AwsInvalidInputError, expected[name]!);
  }
});

test("CreateQueue refuses a .fifo name without FifoQueue true, with InvalidParameterValue about the name, and creates no queue", async () => {
  for (const extra of [{}, { Attributes: { FifoQueue: "false" } }]) {
    const name = queueName("fifo-name", true);
    const error = await failure(
      sqs.createQueue({ QueueName: name, ...extra } as never),
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalid(
        "InvalidParameterValue",
        "Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length",
      ),
    );
    await expectNoQueue(name);
  }
});

test("CreateQueue refuses FifoQueue true on a name without .fifo, with InvalidParameterValue, and creates no queue", async () => {
  const name = queueName("no-suffix");
  const error = await failure(
    sqs.createQueue({ QueueName: name, Attributes: { FifoQueue: "true" } }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid(
      "InvalidParameterValue",
      "The name of a FIFO queue can only include alphanumeric characters, hyphens, or underscores, must end with .fifo suffix and be 1 to 80 in length.",
    ),
  );
  await expectNoQueue(name);
});

test('CreateQueue refuses FifoQueue false on a standard name with InvalidAttributeName "Unknown Attribute FifoQueue.", and creates no queue', async () => {
  const name = queueName("fifo-false");
  const error = await failure(
    // The blueprint lists only `true` as a value of FifoQueue.
    sqs.createQueue({
      QueueName: name,
      Attributes: { FifoQueue: "false" } as never,
    }),
  );
  expectError(error, AwsInvalidInputError, unknownAttribute("FifoQueue"));
  await expectNoQueue(name);
});

test("SetQueueAttributes refuses FifoQueue true and false on a standard queue with InvalidAttributeName", async () => {
  const url = await made.create({ QueueName: queueName("set-fifo-std") });
  for (const value of ["true", "false"]) {
    const error = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { FifoQueue: value } as never,
      }),
    );
    expectError(error, AwsInvalidInputError, unknownAttribute("FifoQueue"));
  }
  expect(await attributes(url)).not.toHaveProperty("FifoQueue");
});

test("SetQueueAttributes accepts FifoQueue true on a FIFO queue, changing nothing, and refuses FifoQueue false with InvalidAttributeValue", async () => {
  const url = await createFifo("set-fifo-fifo");
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { FifoQueue: "true" } as never,
  });
  expect((await attributes(url)).FifoQueue).toBe("true");
  const error = await failure(
    sqs.setQueueAttributes({
      QueueUrl: url,
      Attributes: { FifoQueue: "false" } as never,
    }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid(
      "InvalidAttributeValue",
      "Invalid value for the parameter FifoQueue. Reason: Modifying queue type is not supported.",
    ),
  );
  expect((await attributes(url)).FifoQueue).toBe("true");
});

test("CreateQueue and SetQueueAttributes refuse ContentBasedDeduplication, DeduplicationScope and FifoThroughputLimit on a standard queue with InvalidAttributeName", async () => {
  const url = await made.create({ QueueName: queueName("std-set") });
  for (const name of Object.keys(refusedOnStandard)) {
    const value = standardValues[name]!;
    const queue = queueName("std-create");
    const created = await failure(
      sqs.createQueue({
        QueueName: queue,
        Attributes: { [name]: value } as never,
      }),
    );
    expectError(created, AwsInvalidInputError, refusedOnStandard[name]!);
    await expectNoQueue(queue);
    const set = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [name]: value } as never,
      }),
    );
    expectError(set, AwsInvalidInputError, refusedOnStandard[name]!);
  }
});

test("a FIFO queue's ContentBasedDeduplication, DeduplicationScope and FifoThroughputLimit are set by CreateQueue and changed by SetQueueAttributes, shown at once", async () => {
  const url = await createFifo("fifo-change", {
    ContentBasedDeduplication: "true",
    ...highThroughput,
  });
  expect(await fifoSettings(url)).toEqual({
    ContentBasedDeduplication: "true",
    ...highThroughput,
  });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { ContentBasedDeduplication: "false" },
  });
  expect(await fifoSettings(url)).toEqual({
    ContentBasedDeduplication: "false",
    ...highThroughput,
  });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { FifoThroughputLimit: "perQueue" },
  });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { DeduplicationScope: "queue" },
  });
  expect(await fifoSettings(url)).toEqual({
    ContentBasedDeduplication: "false",
    DeduplicationScope: "queue",
    FifoThroughputLimit: "perQueue",
  });
});

test("ContentBasedDeduplication and FifoQueue take true and false in any case and read back in lower case", async () => {
  const url = await made.create({
    QueueName: queueName("case", true),
    Attributes: { FifoQueue: "TRUE", ContentBasedDeduplication: "True" },
  } as never);
  expect(await attributes(url)).toMatchObject({
    FifoQueue: "true",
    ContentBasedDeduplication: "true",
  });
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { ContentBasedDeduplication: "FALSE" } as never,
  });
  expect((await attributes(url)).ContentBasedDeduplication).toBe("false");
});

test("SetQueueAttributes refuses an invalid ContentBasedDeduplication, DeduplicationScope or FifoThroughputLimit on a FIFO queue with InvalidAttributeValue", async () => {
  const url = await createFifo("fifo-invalid");
  const cases: Array<[string, string, string]> = [
    [
      "ContentBasedDeduplication",
      "yes",
      "Invalid value for the parameter ContentBasedDeduplication.",
    ],
    [
      "DeduplicationScope",
      "foo",
      "Invalid value for the parameter DeduplicationScope. Reason: not a supported value.",
    ],
    [
      "FifoThroughputLimit",
      "foo",
      "Invalid value for the parameter FifoThroughputLimit. Reason: not a supported value.",
    ],
  ];
  for (const [name, value, message] of cases) {
    const error = await failure(
      sqs.setQueueAttributes({
        QueueUrl: url,
        Attributes: { [name]: value } as never,
      }),
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalid("InvalidAttributeValue", message),
    );
  }
  expect(await fifoSettings(url)).toEqual(standardValues);
});

test("CreateQueue refuses FifoThroughputLimit perMessageGroupId without DeduplicationScope messageGroup, and creates no queue", async () => {
  const name = queueName("permg-create", true);
  const error = await failure(
    sqs.createQueue({
      QueueName: name,
      Attributes: {
        FifoQueue: "true",
        FifoThroughputLimit: "perMessageGroupId",
      },
    } as never),
  );
  expectError(error, AwsInvalidInputError, perMessageGroupNeedsScope);
  await expectNoQueue(name);
});

test("SetQueueAttributes refuses FifoThroughputLimit perMessageGroupId while DeduplicationScope is queue, and accepts both high-throughput values in one call", async () => {
  const url = await createFifo("permg-set");
  const error = await failure(
    sqs.setQueueAttributes({
      QueueUrl: url,
      Attributes: { FifoThroughputLimit: "perMessageGroupId" },
    }),
  );
  expectError(error, AwsInvalidInputError, perMessageGroupNeedsScope);
  expect(await fifoSettings(url)).toEqual(standardValues);
  await sqs.setQueueAttributes({ QueueUrl: url, Attributes: highThroughput });
  expect(await fifoSettings(url)).toMatchObject(highThroughput);
});

test("with FifoThroughputLimit perMessageGroupId, setting DeduplicationScope queue alone is refused and changes nothing; setting it with FifoThroughputLimit perQueue in one call is accepted", async () => {
  const url = await createFifo("permg-back", highThroughput);
  const error = await failure(
    sqs.setQueueAttributes({
      QueueUrl: url,
      Attributes: { DeduplicationScope: "queue" },
    }),
  );
  expectError(error, AwsInvalidInputError, perMessageGroupNeedsScope);
  expect(await fifoSettings(url)).toMatchObject(highThroughput);
  await sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: {
      DeduplicationScope: "queue",
      FifoThroughputLimit: "perQueue",
    },
  });
  expect(await fifoSettings(url)).toEqual(standardValues);
});

test("FifoThroughputLimit perQueue is accepted with DeduplicationScope messageGroup", async () => {
  const url = await createFifo("mg-perqueue", {
    DeduplicationScope: "messageGroup",
  });
  expect(await fifoSettings(url)).toMatchObject({
    DeduplicationScope: "messageGroup",
    FifoThroughputLimit: "perQueue",
  });
});

test("CreateQueue on an existing FIFO queue's name with FifoQueue true returns the same URL; without FifoQueue it is refused for the .fifo name", async () => {
  const url = await createFifo("fifo-again");
  const name = url.split("/").at(-1)!;
  const again = await sqs.createQueue({
    QueueName: name,
    Attributes: { FifoQueue: "true" },
  });
  expect(again.QueueUrl).toBe(url);
  const error = await failure(sqs.createQueue({ QueueName: name }));
  expectError(
    error,
    AwsInvalidInputError,
    invalid(
      "InvalidParameterValue",
      "Can only include alphanumeric characters, hyphens, or underscores. 1 to 80 in length",
    ),
  );
});
