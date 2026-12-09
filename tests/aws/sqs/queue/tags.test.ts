import { afterAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
  AwsNotFoundError,
  type CreateQueueInput,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  attributes,
  failure,
  missingQueue,
  queueName,
  queues,
  sdk,
  sqs,
} from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

function numbered(count: number): Record<string, string> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`tag${i}`, "x"]),
  );
}

async function tagsOf(url: string) {
  return (await sqs.listQueueTags({ QueueUrl: url })).Tags;
}

// SQS refuses bad tags with InvalidParameterValue (400). Too many tags match
// the entry of kind quota, by its message, and other bad tags the entry of
// kind invalid input.
function refused(message: string) {
  return { code: "InvalidParameterValue", status: 400, message };
}
const tooMany = refused("Too many tags added for queue {queue_name}.");
const longKey = refused(
  "Tag keys must be between 1 and 128 characters in length.",
);
const longValue = refused(
  "Tag values must be between 0 and 256 characters in length.",
);
const reserved = refused(
  "Caller is an end user and not allowed to mutate system tags",
);
const keyCharacters = refused(
  "Tag keys may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
);
const valueCharacters = refused(
  "Tag values may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
);

// Asserts that CreateQueue refuses the tags with `entry` and makes no queue.
async function expectCreateRefused(
  label: string,
  tags: CreateQueueInput["tags"],
  entry: ReturnType<typeof refused>,
) {
  const name = queueName(label);
  const error = await failure(sqs.createQueue({ QueueName: name, tags }));
  expectError(
    error,
    entry === tooMany ? AwsQuotaExceededError : AwsInvalidInputError,
    entry,
  );
  expectError(
    await failure(sqs.getQueueUrl({ QueueName: name })),
    AwsNotFoundError,
    missingQueue,
  );
  return { error, name };
}

test("tags given to CreateQueue are listed by ListQueueTags at once and are not among the attributes from GetQueueAttributes", async () => {
  const url = await made.create({
    QueueName: queueName("tags-create"),
    tags: { team: "a", env: "b" },
  });
  expect(await tagsOf(url)).toEqual({ team: "a", env: "b" });
  const read = await attributes(url);
  expect(Object.values(read)).not.toContain("a");
  expect(Object.keys(read).some((key) => /tag/i.test(key))).toBe(false);
});

test("ListQueueTags on a queue without tags answers with no Tags member", async () => {
  const url = await made.create({ QueueName: queueName("tags-none") });
  // The SDK, to see the answer as sent, without the client's types.
  const { $metadata, ...answer } = await sdk.listQueueTags({ QueueUrl: url });
  expect($metadata.httpStatusCode).toBe(200);
  expect(answer).toEqual({});
  expect(await tagsOf(url)).toBeUndefined();
});

test("CreateQueue accepts an empty tags map and makes an untagged queue", async () => {
  const url = await made.create({
    QueueName: queueName("tags-empty-create"),
    tags: {},
  });
  expect(await tagsOf(url)).toBeUndefined();
});

test("TagQueue adds new keys, overwrites the values of existing keys, keeps keys not in the request, and is listed at once", async () => {
  const url = await made.create({
    QueueName: queueName("tags-tag"),
    tags: { a: "1", b: "2" },
  });
  await sqs.tagQueue({ QueueUrl: url, Tags: { a: "9", c: "3" } });
  expect(await tagsOf(url)).toEqual({ a: "9", b: "2", c: "3" });
});

test("UntagQueue removes only the named keys, ignores keys that are not there, and is listed at once", async () => {
  const url = await made.create({
    QueueName: queueName("tags-untag"),
    tags: { a: "1", b: "2", c: "3" },
  });
  await sqs.untagQueue({ QueueUrl: url, TagKeys: ["b", "absent"] });
  expect(await tagsOf(url)).toEqual({ a: "1", c: "3" });
});

test("TagQueue with an empty Tags map and UntagQueue with empty TagKeys are refused with MissingParameter (400)", async () => {
  const url = await made.create({
    QueueName: queueName("tags-empty"),
    tags: { a: "1" },
  });
  expectError(
    await failure(sqs.tagQueue({ QueueUrl: url, Tags: {} })),
    AwsInvalidInputError,
    {
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter Tags.",
    },
  );
  expectError(
    await failure(sqs.untagQueue({ QueueUrl: url, TagKeys: [] })),
    AwsInvalidInputError,
    {
      code: "MissingParameter",
      status: 400,
      message: "The request must contain the parameter TagKeys.",
    },
  );
  expect(await tagsOf(url)).toEqual({ a: "1" });
});

test("CreateQueue accepts 50 tags and refuses 51 with InvalidParameterValue (400), making no queue", async () => {
  const url = await made.create({
    QueueName: queueName("tags-50"),
    tags: numbered(50),
  });
  expect(await tagsOf(url)).toEqual(numbered(50));
  const { error, name } = await expectCreateRefused(
    "tags-51",
    numbered(51),
    tooMany,
  );
  expect(error.message).toBe(`Too many tags added for queue ${name}.`);
});

test("TagQueue refuses to take a queue from 50 to 51 tags, or to give an untagged queue 51 at once, and still overwrites a value at 50", async () => {
  const full = await made.create({
    QueueName: queueName("tags-full"),
    tags: numbered(50),
  });
  const fullName = full.split("/").at(-1)!;
  const extra = await failure(
    sqs.tagQueue({ QueueUrl: full, Tags: { extra: "x" } }),
  );
  expectError(extra, AwsQuotaExceededError, tooMany);
  expect(extra.message).toBe(`Too many tags added for queue ${fullName}.`);
  await sqs.tagQueue({ QueueUrl: full, Tags: { tag0: "y" } });
  expect(await tagsOf(full)).toEqual({ ...numbered(50), tag0: "y" });

  const empty = await made.create({ QueueName: queueName("tags-51-once") });
  expectError(
    await failure(sqs.tagQueue({ QueueUrl: empty, Tags: numbered(51) })),
    AwsQuotaExceededError,
    tooMany,
  );
  // None of the 51 were added.
  expect(await tagsOf(empty)).toBeUndefined();
});

test("tag keys may have up to 128 characters and values up to 256, and a value may be empty; longer ones and an empty key are refused with InvalidParameterValue (400)", async () => {
  const url = await made.create({ QueueName: queueName("tags-lengths") });
  const key128 = "k".repeat(128);
  const value256 = "v".repeat(256);
  await sqs.tagQueue({
    QueueUrl: url,
    Tags: { [key128]: value256, empty: "" },
  });
  expect(await tagsOf(url)).toEqual({ [key128]: value256, empty: "" });

  const tagError = (Tags: Record<string, string>) =>
    failure(sqs.tagQueue({ QueueUrl: url, Tags }));
  expectError(
    await tagError({ ["k".repeat(129)]: "x" }),
    AwsInvalidInputError,
    longKey,
  );
  expectError(await tagError({ "": "x" }), AwsInvalidInputError, longKey);
  expectError(
    await tagError({ v: "v".repeat(257) }),
    AwsInvalidInputError,
    longValue,
  );

  await expectCreateRefused(
    "tags-long-key",
    { ["k".repeat(129)]: "x" },
    longKey,
  );
  await expectCreateRefused(
    "tags-long-value",
    { v: "v".repeat(257) },
    longValue,
  );
});

test("tag keys beginning with aws: are refused by CreateQueue and TagQueue, and AWS: is refused with its own message", async () => {
  await expectCreateRefused("tags-aws", { "aws:team": "a" }, reserved);
  const url = await made.create({ QueueName: queueName("tags-aws") });
  expectError(
    await failure(sqs.tagQueue({ QueueUrl: url, Tags: { "aws:team": "a" } })),
    AwsInvalidInputError,
    reserved,
  );
  expectError(
    await failure(sqs.tagQueue({ QueueUrl: url, Tags: { "AWS:team": "a" } })),
    AwsInvalidInputError,
    refused(
      'Invalid System Tag: AWS:team must be prefixed with "aws:" in lowercase.',
    ),
  );
  expect(await tagsOf(url)).toBeUndefined();
});

test("tag keys and values with * or # are refused with InvalidParameterValue (400)", async () => {
  await expectCreateRefused("tags-star", { "a*b": "1" }, keyCharacters);
  const url = await made.create({ QueueName: queueName("tags-chars") });
  const tagError = (Tags: Record<string, string>) =>
    failure(sqs.tagQueue({ QueueUrl: url, Tags }));
  expectError(
    await tagError({ "a*b": "x" }),
    AwsInvalidInputError,
    keyCharacters,
  );
  expectError(
    await tagError({ "a#b": "x" }),
    AwsInvalidInputError,
    keyCharacters,
  );
  expectError(
    await tagError({ s: "a*b" }),
    AwsInvalidInputError,
    valueCharacters,
  );
  expectError(
    await tagError({ s: "a#b" }),
    AwsInvalidInputError,
    valueCharacters,
  );
  // Every allowed symbol, and whitespace, is accepted.
  await sqs.tagQueue({
    QueueUrl: url,
    Tags: { "a _.:/=+-@ b": "a _.:/=+-@ b" },
  });
  expect(await tagsOf(url)).toEqual({ "a _.:/=+-@ b": "a _.:/=+-@ b" });
});

test("tag keys are case-sensitive: Team and team are kept as two tags", async () => {
  const url = await made.create({
    QueueName: queueName("tags-case"),
    tags: { Team: "A" },
  });
  await sqs.tagQueue({ QueueUrl: url, Tags: { team: "b" } });
  expect(await tagsOf(url)).toEqual({ Team: "A", team: "b" });
  await sqs.untagQueue({ QueueUrl: url, TagKeys: ["TEAM"] });
  expect(await tagsOf(url)).toEqual({ Team: "A", team: "b" });
});
