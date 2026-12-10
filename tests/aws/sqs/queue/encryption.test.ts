import { afterAll, expect, test } from "vitest";
import {
  attributes,
  failure,
  queueName,
  queues,
  region,
  sdk,
  sqs,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  type CreateQueueInput,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import { createKey, scheduleDeletion } from "./kms.ts";

const made = queues();
const keys: string[] = [];
afterAll(async () => {
  await made.destroyAll();
  for (const key of keys) await scheduleDeletion(key);
});

const newQueue = (label: string, attrs?: CreateQueueInput["Attributes"]) =>
  made.create({ QueueName: queueName(label), Attributes: attrs });

const set = (url: string, Attributes: Record<string, string>) =>
  sqs.setQueueAttributes({ QueueUrl: url, Attributes: Attributes as never });

// The encryption attributes of the queue, leaving out those it doesn't have.
async function encryption(url: string) {
  const read = await attributes(url);
  const names = [
    "KmsMasterKeyId",
    "KmsDataKeyReusePeriodSeconds",
    "SqsManagedSseEnabled",
  ];
  return Object.fromEntries(
    Object.entries(read).filter(([name]) => names.includes(name)),
  );
}

const awsKey = {
  KmsMasterKeyId: "alias/aws/sqs",
  KmsDataKeyReusePeriodSeconds: "300",
  SqsManagedSseEnabled: "false",
};
const reuseRefused = {
  kind: "invalid input",
  code: "InvalidAttributeValue",
  status: 400,
};

test('a new queue has SqsManagedSseEnabled "true" and no KmsMasterKeyId or KmsDataKeyReusePeriodSeconds', async () => {
  const url = await newQueue("sse-default");
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "true" });
});

test('a queue created with SqsManagedSseEnabled "false" reads back "false", with no KMS attributes', async () => {
  const url = await newQueue("sse-off", { SqsManagedSseEnabled: "false" });
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "false" });
});

test('KmsMasterKeyId alias/aws/sqs, set by CreateQueue or by SetQueueAttributes, reads back as sent with KmsDataKeyReusePeriodSeconds "300" and SqsManagedSseEnabled "false"', async () => {
  const created = await newQueue("kms-create", {
    KmsMasterKeyId: "alias/aws/sqs",
  });
  expect(await encryption(created)).toEqual(awsKey);
  const url = await newQueue("kms-set");
  await set(url, { KmsMasterKeyId: "alias/aws/sqs" });
  expect(await encryption(url)).toEqual(awsKey);
});

test('setting KmsMasterKeyId to an empty string removes the key and KmsDataKeyReusePeriodSeconds and leaves the queue unencrypted, SqsManagedSseEnabled "false"', async () => {
  const url = await newQueue("kms-remove", { KmsMasterKeyId: "alias/aws/sqs" });
  await set(url, { KmsMasterKeyId: "" });
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "false" });
});

test('setting SqsManagedSseEnabled "true" on a queue with a KMS key removes the key and KmsDataKeyReusePeriodSeconds', async () => {
  const url = await newQueue("kms-to-sse", { KmsMasterKeyId: "alias/aws/sqs" });
  await set(url, { SqsManagedSseEnabled: "true" });
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "true" });
});

test('KmsMasterKeyId with SqsManagedSseEnabled "true" in one request is refused by CreateQueue and SetQueueAttributes with InvalidAttributeName; with "false" it is accepted', async () => {
  const both = {
    KmsMasterKeyId: "alias/aws/sqs",
    SqsManagedSseEnabled: "true",
  };
  const message =
    "You can use one type of server-side encryption (SSE) at one time. You can either enable KMS SSE or SQS SSE.";
  const entry = {
    kind: "invalid input",
    code: "InvalidAttributeName",
    status: 400,
  };
  const created = await failure(
    sqs.createQueue({
      QueueName: queueName("kms-both"),
      Attributes: both as never,
    }),
  );
  expectError(created, AwsInvalidInputError, entry);
  expect(created.message).toBe(message);
  const url = await newQueue("kms-both-set");
  const error = await failure(set(url, both));
  expectError(error, AwsInvalidInputError, entry);
  expect(error.message).toBe(message);
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "true" });
  await set(url, {
    KmsMasterKeyId: "alias/aws/sqs",
    SqsManagedSseEnabled: "false",
  });
  expect(await encryption(url)).toEqual(awsKey);
});

test("KmsDataKeyReusePeriodSeconds 60 and 86400 are accepted and read back; 59 and 86401 are refused with InvalidAttributeValue", async () => {
  const url = await newQueue("kms-reuse", { KmsMasterKeyId: "alias/aws/sqs" });
  for (const period of ["60", "86400"]) {
    await set(url, { KmsDataKeyReusePeriodSeconds: period });
    expect(await encryption(url)).toEqual({
      ...awsKey,
      KmsDataKeyReusePeriodSeconds: period,
    });
  }
  for (const period of ["59", "86401"]) {
    const error = await failure(
      set(url, { KmsDataKeyReusePeriodSeconds: period }),
    );
    expectError(error, AwsInvalidInputError, reuseRefused);
    expect(error.message).toBe(
      "Invalid value for the parameter KmsDataKeyReusePeriodSeconds.",
    );
  }
  expect((await encryption(url)).KmsDataKeyReusePeriodSeconds).toBe("86400");
});

test("KmsDataKeyReusePeriodSeconds without a KMS key is accepted by CreateQueue and SetQueueAttributes and range-checked, but not read back until a key is set, when it reads back as sent instead of 300", async () => {
  const created = await newQueue("reuse-no-key", {
    KmsDataKeyReusePeriodSeconds: "120",
  });
  expect(await encryption(created)).toEqual({ SqsManagedSseEnabled: "true" });
  const url = await newQueue("reuse-no-key-set");
  await set(url, { KmsDataKeyReusePeriodSeconds: "120" });
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "true" });
  await set(url, { KmsMasterKeyId: "alias/aws/sqs" });
  expect(await encryption(url)).toEqual({
    ...awsKey,
    KmsDataKeyReusePeriodSeconds: "120",
  });
  await set(created, { KmsMasterKeyId: "alias/aws/sqs" });
  expect(await encryption(created)).toEqual({
    ...awsKey,
    KmsDataKeyReusePeriodSeconds: "120",
  });
  const error = await failure(
    set(created, { KmsDataKeyReusePeriodSeconds: "59" }),
  );
  expectError(error, AwsInvalidInputError, reuseRefused);
});

test("a KmsMasterKeyId that names no key (a missing alias, key ID or key ARN, another region's key, or not a key name at all) is accepted and reads back as sent", async () => {
  const url = await newQueue("kms-missing");
  const account = url.split("/").at(-2);
  const uuid = "11111111-2222-3333-4444-555555555555";
  for (const key of [
    "alias/does-not-exist",
    uuid,
    `arn:aws:kms:${region}:${account}:key/${uuid}`,
    `arn:aws:kms:us-east-1:111122223333:key/${uuid}`,
    "not a key!",
  ]) {
    await set(url, { KmsMasterKeyId: key });
    expect(await encryption(url)).toEqual({ ...awsKey, KmsMasterKeyId: key });
  }
});

test("a custom KMS key given by key ID or by key ARN reads back as given", async () => {
  const key = await createKey();
  keys.push(key.KeyId!);
  for (const id of [key.KeyId!, key.Arn!]) {
    const url = await newQueue("kms-custom", { KmsMasterKeyId: id });
    expect(await encryption(url)).toEqual({ ...awsKey, KmsMasterKeyId: id });
  }
});

test("SendMessage to a queue whose KmsMasterKeyId names no key fails with KmsNotFound, status 400, carrying KMS's NotFoundException", async () => {
  const url = await newQueue("kms-send", {
    KmsMasterKeyId: "alias/does-not-exist",
  });
  const error: any = await sdk
    .sendMessage({ QueueUrl: url, MessageBody: "hello" })
    .then(
      () => undefined,
      (e) => e,
    );
  expect(error?.name).toBe("KmsNotFound");
  expect(error.$metadata.httpStatusCode).toBe(400);
  const account = url.split("/").at(-2);
  // SQS quotes the KMS error, with the alias as a full ARN.
  expect(error.message).toMatch(
    new RegExp(
      `^Alias arn:aws:kms:${region}:${account}:alias/does-not-exist is not found\\. \\(Service: AWSKMS; Status Code: 400; Error Code: NotFoundException; Request ID: [\\w-]+; Proxy: null\\)$`,
    ),
  );
});

test('one SetQueueAttributes that sends KmsMasterKeyId "" and SqsManagedSseEnabled "true" removes the key and turns SSE-SQS on', async () => {
  const url = await newQueue("kms-back-to-sse", {
    KmsMasterKeyId: "alias/aws/sqs",
  });
  expect(await encryption(url)).toEqual(awsKey);
  await set(url, { KmsMasterKeyId: "", SqsManagedSseEnabled: "true" });
  expect(await encryption(url)).toEqual({ SqsManagedSseEnabled: "true" });
});

test("KmsDataKeyReusePeriodSeconds that isn't an integer is refused by SetQueueAttributes and CreateQueue, and 59 by CreateQueue, with InvalidAttributeValue", async () => {
  const url = await newQueue("kms-reuse-text", {
    KmsMasterKeyId: "alias/aws/sqs",
  });
  for (const period of ["abc", "1.5"]) {
    expectError(
      await failure(set(url, { KmsDataKeyReusePeriodSeconds: period })),
      AwsInvalidInputError,
      reuseRefused,
    );
  }
  expect(await encryption(url)).toEqual(awsKey);
  for (const period of ["abc", "59"]) {
    const name = queueName("kms-reuse-create");
    expectError(
      await failure(
        sqs.createQueue({
          QueueName: name,
          Attributes: {
            KmsMasterKeyId: "alias/aws/sqs",
            KmsDataKeyReusePeriodSeconds: period,
          },
        }),
      ),
      AwsInvalidInputError,
      reuseRefused,
    );
    const missing = await failure(sqs.getQueueUrl({ QueueName: name }));
    expect(missing.code).toBe("QueueDoesNotExist");
  }
});
