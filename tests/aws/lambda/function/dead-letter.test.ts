import { SQS } from "@aws-sdk/client-sqs";
import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  region,
  roles,
  waitReady,
} from "../helpers.ts";
import { accountId, cleanups } from "./helpers-resources.ts";

const sqs = new SQS({ region });
// Registered before `functions()`, so that the functions are deleted first.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

// Creates an SQS queue, deleted after the file's tests, and returns its ARN.
async function createQueue(label: string): Promise<string> {
  const { QueueUrl } = await sqs.createQueue({ QueueName: name(label) });
  cleanup(() => sqs.deleteQueue({ QueueUrl }));
  const { Attributes } = await sqs.getQueueAttributes({
    QueueUrl,
    AttributeNames: ["QueueArn"],
  });
  return Attributes!.QueueArn!;
}

const sendMessage = (Resource: string) => [
  { Effect: "Allow", Action: "sqs:SendMessage", Resource },
];

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

test("DeadLetterConfig.TargetArn, a queue that the role may send to, is returned by CreateFunction and read back, and UpdateFunctionConfiguration with TargetArn '' removes the key DeadLetterConfig", async () => {
  const queue = await createQueue("dlq");
  const Role = await role("dlq", sendMessage(queue));
  const created = await createFunction("dlq", Role, {
    DeadLetterConfig: { TargetArn: queue },
  });
  expect(created.DeadLetterConfig).toEqual({ TargetArn: queue });
  const FunctionName = created.FunctionName!;
  expect((await waitReady(FunctionName)).DeadLetterConfig).toEqual({
    TargetArn: queue,
  });
  await lambda.updateFunctionConfiguration({
    FunctionName,
    DeadLetterConfig: { TargetArn: "" },
  });
  expect(await waitReady(FunctionName)).not.toHaveProperty("DeadLetterConfig");
});

test("CreateFunction refuses a dead-letter queue that the role may not send to with InvalidParameterValueException (400)", async () => {
  const queue = await createQueue("dlq-denied");
  const Role = await role("dlq-denied");
  expectError(
    await failure(
      createFunction("dlq-denied", Role, {
        DeadLetterConfig: { TargetArn: queue },
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "The provided execution role does not have permissions to call SendMessage on SQS",
    ),
  );
});

test("CreateFunction refuses a dead-letter queue that doesn't exist, for a role that may send to any queue, with InvalidParameterValueException (400) that gives SQS's error", async () => {
  const account = await accountId();
  const queue = `arn:aws:sqs:${region}:${account}:${name("missing")}`;
  const Role = await role("dlq-missing", sendMessage("*"));
  expectError(
    await failure(
      createFunction("dlq-missing", Role, {
        DeadLetterConfig: { TargetArn: queue },
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Error occurred while SendMessage. SQS Error Code: AWS.SimpleQueueService.NonExistentQueue. SQS Error Message: The specified queue does not exist.",
    ),
  );
});
