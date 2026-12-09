import { afterAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/sqs/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  missingQueue,
  queueName,
  queues,
  region,
  sqs,
} from "./helpers.ts";

const made = queues();
afterAll(() => made.destroyAll());

function arnOf(url: string): string {
  const [account, name] = url.split("/").slice(-2);
  return `arn:aws:sqs:${region}:${account}:${name}`;
}

async function expectNoQueue(name: string) {
  const error = await failure(sqs.getQueueUrl({ QueueName: name }));
  expectError(error, AwsNotFoundError, missingQueue);
}

const parameter = "InvalidParameterValue";
const attribute = "InvalidAttributeValue";

// Asserts that CreateQueue, given the input under a new name, is refused
// with AwsInvalidInputError, the code and this exact message, and that no
// queue of the name exists afterwards. The message is compared whole,
// rather than through expectError's template, because many of them quote
// JSON, whose braces a template would read as placeholders.
async function expectCreateRefused(
  input: { fifo?: boolean; Attributes?: object; tags?: object },
  code: string,
  message: string,
) {
  const name = queueName("create-refused", input.fifo);
  const error = await failure(
    sqs.createQueue({
      QueueName: name,
      Attributes: input.Attributes,
      tags: input.tags,
    } as never),
  );
  expectError(error, AwsInvalidInputError, { code, status: 400 });
  expect(error.message, JSON.stringify(input)).toBe(message);
  await expectNoQueue(name);
}

test("CreateQueue refuses a Policy statement without Resource, one with two Resources, and one with Action s3:GetObject, with the same codes and messages as SetQueueAttributes, and creates no queue", async () => {
  const url = await made.create({ QueueName: queueName("create-policy") });
  const arn = arnOf(url);
  const account = url.split("/").at(-2)!;
  const policyWith = (change: object) =>
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: "*",
          Action: "sqs:SendMessage",
          Resource: arn,
          ...change,
        },
      ],
    });
  const noResource = JSON.stringify({
    Version: "2012-10-17",
    Statement: [{ Effect: "Allow", Principal: "*", Action: "sqs:SendMessage" }],
  });
  await expectCreateRefused(
    { Attributes: { Policy: noResource } },
    attribute,
    "Invalid value for the parameter Policy. Reason: Missing required field Resource.",
  );
  const twoResources = policyWith({
    Resource: [`arn:aws:sqs:${region}:${account}:other`, arn],
  });
  await expectCreateRefused(
    { Attributes: { Policy: twoResources } },
    parameter,
    `Value ${twoResources} for parameter Policy is invalid. Reason: Each statement in the policy should have exactly one resource..`,
  );
  await expectCreateRefused(
    { Attributes: { Policy: policyWith({ Action: "s3:GetObject" }) } },
    parameter,
    "Value s3:GetObject for parameter ActionName is invalid. Reason: Please refer to the appropriate WSDL for a list of valid actions.",
  );
});

test("CreateQueue refuses the RedrivePolicy inputs that SetQueueAttributes refuses (maxReceiveCount 0 or 1001, no maxReceiveCount, no deadLetterTargetArn, an extra key, text that isn't JSON, a malformed deadLetterTargetArn, a dead-letter queue whose RedriveAllowPolicy is denyAll), with the same codes and messages, and creates no queue", async () => {
  const dlq = arnOf(await made.create({ QueueName: queueName("create-dlq") }));
  const denied = arnOf(
    await made.create({
      QueueName: queueName("create-denied"),
      Attributes: { RedriveAllowPolicy: `{"redrivePermission":"denyAll"}` },
    }),
  );
  const invalid = (sent: string, reason: string) =>
    `Value ${sent} for parameter RedrivePolicy is invalid. Reason: ${reason}`;
  const refusedWithParameter: Array<[object, string]> = [
    [
      { deadLetterTargetArn: dlq, maxReceiveCount: 0 },
      "Invalid value for maxReceiveCount: 0, valid values are from 1 to 1000 both inclusive.",
    ],
    [
      { deadLetterTargetArn: dlq, maxReceiveCount: 1001 },
      "Invalid value for maxReceiveCount: 1001, valid values are from 1 to 1000 both inclusive.",
    ],
    [
      { deadLetterTargetArn: dlq },
      "Redrive policy does not contain mandatory attribute: maxReceiveCount.",
    ],
    [
      { maxReceiveCount: 5 },
      "Redrive policy does not contain mandatory attribute: deadLetterTargetArn.",
    ],
    [
      { deadLetterTargetArn: dlq, maxReceiveCount: 5, foo: 1 },
      "Only following attributes are supported: [maxReceiveCount, deadLetterTargetArn].",
    ],
    [
      { deadLetterTargetArn: "not-an-arn", maxReceiveCount: 5 },
      "Invalid value for deadLetterTargetArn.",
    ],
  ];
  for (const [policy, reason] of refusedWithParameter) {
    const sent = JSON.stringify(policy);
    await expectCreateRefused(
      { Attributes: { RedrivePolicy: sent } },
      parameter,
      invalid(sent, reason),
    );
  }
  await expectCreateRefused(
    { Attributes: { RedrivePolicy: "{bad" } },
    attribute,
    "Invalid value for the parameter RedrivePolicy. Reason: Redrive policy is not a valid JSON map.",
  );
  await expectCreateRefused(
    {
      Attributes: {
        RedrivePolicy: JSON.stringify({
          deadLetterTargetArn: denied,
          maxReceiveCount: 5,
        }),
      },
    },
    parameter,
    invalid(
      `RedrivePolicy(maxReceiveCount=5, deadLetterTargetArn=${denied})`,
      "The value for the dead-letter queue's RedriveAllowPolicy attribute prevents you from completing this request.",
    ),
  );
});

test("CreateQueue refuses the RedriveAllowPolicy inputs that SetQueueAttributes refuses (byQueue with 11 sourceQueueArns, byQueue without sourceQueueArns, a source that isn't an ARN, sourceQueueArns with allowAll, an unknown redrivePermission, {}), with the same codes and messages, and creates no queue", async () => {
  const url = await made.create({ QueueName: queueName("create-allow") });
  const source = `${arnOf(url)}-source`;
  const invalid = (sent: string, reason: string) =>
    `Value ${sent} for parameter RedriveAllowPolicy is invalid. Reason: Amazon SQS can't create the redrive allow policy. ${reason}`;
  const refusedWithParameter: Array<[string, string]> = [
    [
      JSON.stringify({
        redrivePermission: "byQueue",
        sourceQueueArns: Array.from({ length: 11 }, (_, i) => `${source}-${i}`),
      }),
      "The maximum number of source queue ARNs you can specify is 10.",
    ],
    [
      `{"redrivePermission":"byQueue"}`,
      "When you specify the byQueue permission type, you must also specify one or more sourceQueueArns values.",
    ],
    [
      `{"redrivePermission":"byQueue","sourceQueueArns":["not-an-arn"]}`,
      "One or more of the specified source queue ARNs are not valid ARNs.",
    ],
    [
      JSON.stringify({
        redrivePermission: "allowAll",
        sourceQueueArns: [source],
      }),
      "To specify one or more source queue ARNs, you must set redrivePermission to byQueue.",
    ],
  ];
  for (const [sent, reason] of refusedWithParameter) {
    await expectCreateRefused(
      { Attributes: { RedriveAllowPolicy: sent } },
      parameter,
      invalid(sent, reason),
    );
  }
  for (const sent of [`{"redrivePermission":"nope"}`, "{}"]) {
    await expectCreateRefused(
      { Attributes: { RedriveAllowPolicy: sent } },
      attribute,
      "Invalid value for the parameter RedriveAllowPolicy. Reason: Amazon SQS can't create the redrive allow policy, as it’s in an unsupported format.",
    );
  }
});

test('CreateQueue of a FIFO queue refuses DeduplicationScope foo and FifoThroughputLimit foo with the messages of SetQueueAttributes, and ContentBasedDeduplication yes with InvalidAttributeValue "Invalid value for the parameter yes." where SetQueueAttributes names ContentBasedDeduplication, and creates no queue', async () => {
  const cases: Array<[string, string, string]> = [
    [
      "ContentBasedDeduplication",
      "yes",
      "Invalid value for the parameter yes.",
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
    await expectCreateRefused(
      { fifo: true, Attributes: { FifoQueue: "true", [name]: value } },
      attribute,
      message,
    );
  }
});

test("CreateQueue refuses the tag key AWS:team, an empty tag key, and a tag value with *, with the InvalidParameterValue messages of TagQueue, and creates no queue", async () => {
  await expectCreateRefused(
    { tags: { "AWS:team": "a" } },
    parameter,
    'Invalid System Tag: AWS:team must be prefixed with "aws:" in lowercase.',
  );
  await expectCreateRefused(
    { tags: { "": "x" } },
    parameter,
    "Tag keys must be between 1 and 128 characters in length.",
  );
  await expectCreateRefused(
    { tags: { v: "a*b" } },
    parameter,
    "Tag values may only contain unicode letters, digits, whitespace, or one of these symbols: _ . : / = + - @",
  );
});

test("a tag value beginning with aws: is accepted by CreateQueue and by TagQueue, and listed as sent", async () => {
  const created = await made.create({
    QueueName: queueName("tag-aws-value"),
    tags: { team: "aws:x" },
  });
  expect((await sqs.listQueueTags({ QueueUrl: created })).Tags).toEqual({
    team: "aws:x",
  });
  const tagged = await made.create({ QueueName: queueName("tag-aws-value") });
  await sqs.tagQueue({ QueueUrl: tagged, Tags: { team: "aws:y" } });
  expect((await sqs.listQueueTags({ QueueUrl: tagged })).Tags).toEqual({
    team: "aws:y",
  });
});
