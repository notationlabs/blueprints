import { setTimeout as sleep } from "node:timers/promises";
import { SQS } from "@aws-sdk/client-sqs";
import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { iam } from "../../iam/helpers.ts";
import { failure, functions, name, region, roles } from "../helpers.ts";
import { cleanups } from "./helpers-resources.ts";

const sqs = new SQS({ region });
// Registered before `functions()`, so that the functions are deleted first.
const cleanup = cleanups();
const role = roles();
const createFunction = functions();

const NO_SEND =
  "The provided execution role does not have permissions to call SendMessage on SQS";

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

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

// Gives the role an inline policy with the statements.
async function grant(
  roleArn: string,
  statements: Array<Record<string, unknown>>,
) {
  await iam.putRolePolicy({
    RoleName: roleArn.split("/").pop()!,
    PolicyName: "granted",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: statements,
    }),
  });
}

// Makes the call until it answers something other than the refusal
// `message`, waiting 2, 4, 8 and then 10 seconds between tries, for up to
// five minutes. Returns the answer, or the error, and the milliseconds since
// the first try.
async function retryWhile(message: string, call: () => Promise<unknown>) {
  const start = Date.now();
  for (let wait = 2000; ; wait = Math.min(wait * 2, 10_000)) {
    let outcome: unknown;
    try {
      outcome = await call();
    } catch (error) {
      if (!(error instanceof AwsError)) throw error;
      outcome = error;
    }
    const refused = outcome instanceof AwsError && outcome.message === message;
    if (!refused || Date.now() - start > 300_000) {
      return { outcome, ms: Date.now() - start };
    }
    await sleep(wait);
  }
}

test("CreateFunction's refusal of a dead-letter queue that the role may not send to clears once the role is given sqs:SendMessage: a retry with backoff creates the function", async () => {
  const queue = await createQueue("dlq-grant");
  const Role = await role("dlq-grant");
  const FunctionName = name("dlq-grant");
  const create = () =>
    createFunction("dlq-grant", Role, {
      FunctionName,
      DeadLetterConfig: { TargetArn: queue },
    });
  expectError(await failure(create()), AwsInvalidInputError, invalid(NO_SEND));

  await grant(Role, [
    { Effect: "Allow", Action: "sqs:SendMessage", Resource: queue },
  ]);
  const { outcome, ms } = await retryWhile(NO_SEND, create);
  console.log(`SendMessage refusal cleared after ${ms}ms`);
  expect(outcome).not.toBeInstanceOf(Error);
  expect((outcome as { DeadLetterConfig?: unknown }).DeadLetterConfig).toEqual({
    TargetArn: queue,
  });
});
