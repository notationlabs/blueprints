import { afterAll, expect, test } from "vitest";
import {
  attributes,
  failure,
  queueName,
  queues,
  region,
  sqs,
} from "./helpers.ts";
import { AwsInvalidInputError } from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

// SQS answers most redrive refusals with InvalidParameterValue.
const invalidParameter = {
  kind: "invalid input",
  code: "InvalidParameterValue",
  status: 400,
};
const invalidAttribute = {
  kind: "invalid input",
  code: "InvalidAttributeValue",
  status: 400,
};

function arnOf(url: string): string {
  const [account, name] = url.split("/").slice(-2);
  return `arn:aws:sqs:${region}:${account}:${name}`;
}

const newQueue = (label: string, fifo = false) =>
  made.create({
    QueueName: queueName(label, fifo),
    ...(fifo ? { Attributes: { FifoQueue: "true" as const } } : {}),
  });

const setRedrive = (url: string, RedrivePolicy: string) =>
  sqs.setQueueAttributes({ QueueUrl: url, Attributes: { RedrivePolicy } });
const setAllow = (url: string, RedriveAllowPolicy: string) =>
  sqs.setQueueAttributes({
    QueueUrl: url,
    Attributes: { RedriveAllowPolicy },
  });

// Awaits a SetQueueAttributes that SQS refuses with InvalidParameterValue
// and checks the whole message, which quotes the value sent.
async function expectParameterRefusal(
  call: Promise<unknown>,
  message: string,
): Promise<void> {
  const error = await failure(call);
  expectError(error, AwsInvalidInputError, invalidParameter);
  expect(error.message).toBe(message);
}

test("a RedrivePolicy set by CreateQueue or by SetQueueAttributes reads back at once as compact JSON with deadLetterTargetArn first and maxReceiveCount a number, whatever the whitespace and key order sent", async () => {
  const dlq = arnOf(await newQueue("redrive-dlq"));
  const expected = `{"deadLetterTargetArn":"${dlq}","maxReceiveCount":5}`;
  const created = await made.create({
    QueueName: queueName("redrive-create"),
    Attributes: {
      RedrivePolicy: JSON.stringify(
        { maxReceiveCount: 5, deadLetterTargetArn: dlq },
        null,
        2,
      ),
    },
  });
  expect((await attributes(created)).RedrivePolicy).toBe(expected);
  const source = await newQueue("redrive-set");
  await setRedrive(
    source,
    JSON.stringify({ deadLetterTargetArn: dlq, maxReceiveCount: 5 }),
  );
  expect((await attributes(source)).RedrivePolicy).toBe(expected);
});

test('a maxReceiveCount sent as the string "7" reads back as the number 7', async () => {
  const dlq = arnOf(await newQueue("redrive-str-dlq"));
  const source = await newQueue("redrive-str");
  await setRedrive(
    source,
    JSON.stringify({ deadLetterTargetArn: dlq, maxReceiveCount: "7" }),
  );
  expect((await attributes(source)).RedrivePolicy).toBe(
    `{"deadLetterTargetArn":"${dlq}","maxReceiveCount":7}`,
  );
});

test("setting RedrivePolicy to an empty string removes it, so GetQueueAttributes leaves RedrivePolicy out", async () => {
  const dlq = arnOf(await newQueue("redrive-rm-dlq"));
  const source = await newQueue("redrive-rm");
  await setRedrive(
    source,
    JSON.stringify({ deadLetterTargetArn: dlq, maxReceiveCount: 5 }),
  );
  expect(await attributes(source)).toHaveProperty("RedrivePolicy");
  await setRedrive(source, "");
  expect(await attributes(source)).not.toHaveProperty("RedrivePolicy");
});

test("maxReceiveCount 1 and 1000 are accepted, and 0 and 1001 are refused with InvalidParameterValue that gives the range 1 to 1000", async () => {
  const dlq = arnOf(await newQueue("redrive-range-dlq"));
  const source = await newQueue("redrive-range");
  for (const count of [1, 1000]) {
    await setRedrive(
      source,
      JSON.stringify({ deadLetterTargetArn: dlq, maxReceiveCount: count }),
    );
    expect(JSON.parse((await attributes(source)).RedrivePolicy!)).toEqual({
      deadLetterTargetArn: dlq,
      maxReceiveCount: count,
    });
  }
  for (const count of [0, 1001]) {
    const sent = JSON.stringify({
      deadLetterTargetArn: dlq,
      maxReceiveCount: count,
    });
    await expectParameterRefusal(
      setRedrive(source, sent),
      `Value ${sent} for parameter RedrivePolicy is invalid. Reason: Invalid value for maxReceiveCount: ${count}, valid values are from 1 to 1000 both inclusive.`,
    );
  }
  expect(
    JSON.parse((await attributes(source)).RedrivePolicy!).maxReceiveCount,
  ).toBe(1000);
});

test("a RedrivePolicy without maxReceiveCount or without deadLetterTargetArn, or with another key, is refused, not defaulted", async () => {
  const dlq = arnOf(await newQueue("redrive-missing-dlq"));
  const source = await newQueue("redrive-missing");
  const noCount = JSON.stringify({ deadLetterTargetArn: dlq });
  await expectParameterRefusal(
    setRedrive(source, noCount),
    `Value ${noCount} for parameter RedrivePolicy is invalid. Reason: Redrive policy does not contain mandatory attribute: maxReceiveCount.`,
  );
  const noTarget = JSON.stringify({ maxReceiveCount: 5 });
  await expectParameterRefusal(
    setRedrive(source, noTarget),
    `Value ${noTarget} for parameter RedrivePolicy is invalid. Reason: Redrive policy does not contain mandatory attribute: deadLetterTargetArn.`,
  );
  const extra = JSON.stringify({
    deadLetterTargetArn: dlq,
    maxReceiveCount: 5,
    foo: 1,
  });
  await expectParameterRefusal(
    setRedrive(source, extra),
    `Value ${extra} for parameter RedrivePolicy is invalid. Reason: Only following attributes are supported: [maxReceiveCount, deadLetterTargetArn].`,
  );
  expect(await attributes(source)).not.toHaveProperty("RedrivePolicy");
});

test("a RedrivePolicy that isn't JSON is refused with InvalidAttributeValue", async () => {
  const source = await newQueue("redrive-json");
  const error = await failure(setRedrive(source, "{bad"));
  expectError(error, AwsInvalidInputError, invalidAttribute);
  expect(error.message).toBe(
    "Invalid value for the parameter RedrivePolicy. Reason: Redrive policy is not a valid JSON map.",
  );
});

test("a deadLetterTargetArn of a queue that doesn't exist is refused by SetQueueAttributes and CreateQueue, and a malformed one by SetQueueAttributes", async () => {
  const dlq = await newQueue("redrive-gone-dlq");
  const source = await newQueue("redrive-gone");
  const missing = JSON.stringify({
    deadLetterTargetArn: `${arnOf(dlq)}-missing`,
    maxReceiveCount: 5,
  });
  const reason = `Value ${missing} for parameter RedrivePolicy is invalid. Reason: Dead letter target does not exist.`;
  await expectParameterRefusal(setRedrive(source, missing), reason);
  const created = await failure(
    made.create({
      QueueName: queueName("redrive-gone-create"),
      Attributes: { RedrivePolicy: missing },
    }),
  );
  expectError(created, AwsInvalidInputError, invalidParameter);
  expect(created.message).toBe(reason);
  const malformed = JSON.stringify({
    deadLetterTargetArn: "not-an-arn",
    maxReceiveCount: 5,
  });
  await expectParameterRefusal(
    setRedrive(source, malformed),
    `Value ${malformed} for parameter RedrivePolicy is invalid. Reason: Invalid value for deadLetterTargetArn.`,
  );
});

test("a standard queue with a FIFO dead-letter queue, and a FIFO queue with a standard one, are refused: 'Dead-letter queue must be same type of queue as the source.'", async () => {
  const standard = await newQueue("redrive-std");
  const fifo = await newQueue("redrive-fifo", true);
  for (const [source, dlq] of [
    [standard, fifo],
    [fifo, standard],
  ]) {
    const sent = JSON.stringify({
      deadLetterTargetArn: arnOf(dlq),
      maxReceiveCount: 5,
    });
    await expectParameterRefusal(
      setRedrive(source, sent),
      `Value ${sent} for parameter RedrivePolicy is invalid. Reason: Dead-letter queue must be same type of queue as the source..`,
    );
  }
  const sent = JSON.stringify({
    deadLetterTargetArn: arnOf(standard),
    maxReceiveCount: 5,
  });
  const created = await failure(
    made.create({
      QueueName: queueName("redrive-fifo-create", true),
      Attributes: { FifoQueue: "true", RedrivePolicy: sent },
    }),
  );
  expectError(created, AwsInvalidInputError, invalidParameter);
  expect(created.message).toBe(
    `Value ${sent} for parameter RedrivePolicy is invalid. Reason: Dead-letter queue must be same type of queue as the source..`,
  );
});

test("a queue may be its own dead-letter queue", async () => {
  const source = await newQueue("redrive-self");
  const sent = JSON.stringify({
    deadLetterTargetArn: arnOf(source),
    maxReceiveCount: 5,
  });
  await setRedrive(source, sent);
  expect((await attributes(source)).RedrivePolicy).toBe(sent);
});

test("when the dead-letter queue is deleted, the source queue keeps its RedrivePolicy as it was", async () => {
  const dlq = await newQueue("redrive-del-dlq");
  const source = await newQueue("redrive-del");
  const sent = JSON.stringify({
    deadLetterTargetArn: arnOf(dlq),
    maxReceiveCount: 5,
  });
  await setRedrive(source, sent);
  await sqs.deleteQueue({ QueueUrl: dlq });
  expect((await attributes(source)).RedrivePolicy).toBe(sent);
});

test("a RedriveAllowPolicy of allowAll, denyAll or byQueue reads back at once as compact JSON with redrivePermission first, by CreateQueue or SetQueueAttributes", async () => {
  const dlq = await newQueue("allow-forms");
  const source = arnOf(await newQueue("allow-forms-src"));
  for (const permission of ["allowAll", "denyAll"]) {
    await setAllow(dlq, `{ "redrivePermission" : "${permission}" }`);
    expect((await attributes(dlq)).RedriveAllowPolicy).toBe(
      `{"redrivePermission":"${permission}"}`,
    );
  }
  await setAllow(
    dlq,
    JSON.stringify({ sourceQueueArns: [source], redrivePermission: "byQueue" }),
  );
  expect((await attributes(dlq)).RedriveAllowPolicy).toBe(
    `{"redrivePermission":"byQueue","sourceQueueArns":["${source}"]}`,
  );
  const created = await made.create({
    QueueName: queueName("allow-create"),
    Attributes: { RedriveAllowPolicy: `{"redrivePermission":"denyAll"}` },
  });
  expect((await attributes(created)).RedriveAllowPolicy).toBe(
    `{"redrivePermission":"denyAll"}`,
  );
});

test("setting RedriveAllowPolicy to an empty string removes it, so GetQueueAttributes leaves RedriveAllowPolicy out", async () => {
  const dlq = await newQueue("allow-rm");
  await setAllow(dlq, `{"redrivePermission":"denyAll"}`);
  expect(await attributes(dlq)).toHaveProperty("RedriveAllowPolicy");
  await setAllow(dlq, "");
  expect(await attributes(dlq)).not.toHaveProperty("RedriveAllowPolicy");
});

test("a byQueue RedriveAllowPolicy takes 10 sourceQueueArns and refuses 11, none, or one that isn't an ARN", async () => {
  const dlq = await newQueue("allow-byqueue");
  const arns = (n: number) =>
    Array.from({ length: n }, (_, i) => `${arnOf(dlq)}-source-${i}`);
  const ten = JSON.stringify({
    redrivePermission: "byQueue",
    sourceQueueArns: arns(10),
  });
  await setAllow(dlq, ten);
  expect((await attributes(dlq)).RedriveAllowPolicy).toBe(ten);
  const eleven = JSON.stringify({
    redrivePermission: "byQueue",
    sourceQueueArns: arns(11),
  });
  await expectParameterRefusal(
    setAllow(dlq, eleven),
    `Value ${eleven} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. The maximum number of source queue ARNs you can specify is 10.`,
  );
  for (const none of [
    `{"redrivePermission":"byQueue"}`,
    `{"redrivePermission":"byQueue","sourceQueueArns":[]}`,
  ]) {
    await expectParameterRefusal(
      setAllow(dlq, none),
      `Value ${none} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. When you specify the byQueue permission type, you must also specify one or more sourceQueueArns values.`,
    );
  }
  const notArn = `{"redrivePermission":"byQueue","sourceQueueArns":["not-an-arn"]}`;
  await expectParameterRefusal(
    setAllow(dlq, notArn),
    `Value ${notArn} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. One or more of the specified source queue ARNs are not valid ARNs.`,
  );
  expect((await attributes(dlq)).RedriveAllowPolicy).toBe(ten);
});

test("sourceQueueArns with allowAll or denyAll is refused, and an unknown redrivePermission or an empty object with InvalidAttributeValue", async () => {
  const dlq = await newQueue("allow-bad");
  for (const permission of ["allowAll", "denyAll"]) {
    const sent = JSON.stringify({
      redrivePermission: permission,
      sourceQueueArns: [`${arnOf(dlq)}-source`],
    });
    await expectParameterRefusal(
      setAllow(dlq, sent),
      `Value ${sent} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. To specify one or more source queue ARNs, you must set redrivePermission to byQueue.`,
    );
  }
  for (const sent of [`{"redrivePermission":"nope"}`, "{}"]) {
    const error = await failure(setAllow(dlq, sent));
    expectError(error, AwsInvalidInputError, invalidAttribute);
    expect(error.message).toBe(
      "Invalid value for the parameter RedriveAllowPolicy. Reason: Amazon SQS can't create the redrive allow policy, as it’s in an unsupported format.",
    );
  }
  expect(await attributes(dlq)).not.toHaveProperty("RedriveAllowPolicy");
});

test("a dead-letter queue's RedriveAllowPolicy of denyAll, or byQueue without the source, refuses the source's RedrivePolicy; byQueue with the source allows it; a source already linked keeps its RedrivePolicy when the DLQ later excludes it", async () => {
  const dlq = await newQueue("allow-gate-dlq");
  const source = await newQueue("allow-gate-src");
  const linked = await newQueue("allow-gate-linked");
  const redrive = JSON.stringify({
    deadLetterTargetArn: arnOf(dlq),
    maxReceiveCount: 5,
  });
  await setRedrive(linked, redrive);
  const refusal = `Value RedrivePolicy(maxReceiveCount=5, deadLetterTargetArn=${arnOf(dlq)}) for parameter RedrivePolicy is invalid. Reason: The value for the dead-letter queue's RedriveAllowPolicy attribute prevents you from completing this request.`;
  await setAllow(dlq, `{"redrivePermission":"denyAll"}`);
  await expectParameterRefusal(setRedrive(source, redrive), refusal);
  await setAllow(
    dlq,
    JSON.stringify({
      redrivePermission: "byQueue",
      sourceQueueArns: [`${arnOf(dlq)}-other`],
    }),
  );
  await expectParameterRefusal(setRedrive(source, redrive), refusal);
  expect(await attributes(source)).not.toHaveProperty("RedrivePolicy");
  await setAllow(
    dlq,
    JSON.stringify({
      redrivePermission: "byQueue",
      sourceQueueArns: [arnOf(source)],
    }),
  );
  await setRedrive(source, redrive);
  expect((await attributes(source)).RedrivePolicy).toBe(redrive);
  expect((await attributes(linked)).RedrivePolicy).toBe(redrive);
});
