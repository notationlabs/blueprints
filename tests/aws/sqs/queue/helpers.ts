import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { SQS as AwsSQS } from "@aws-sdk/client-sqs";
import {
  AwsError,
  AwsNetworkError,
  AwsNotFoundError,
  AwsUnavailableError,
  SQS,
  type CreateQueueInput,
} from "../../../../blueprints/aws/sqs/index.ts";

export const region = process.env.AWS_REGION!;
// The AWS SDK client, for the commands that the blueprint doesn't describe,
// and for values that the generated client's types refuse.
export const sdk = new AwsSQS({ region });
export const sqs = new SQS({ region });

// Entries that the blueprint lists for many calls.
export const missingQueue = {
  kind: "not found",
  code: "QueueDoesNotExist",
  status: 400,
  message: "The specified queue does not exist.",
};

/** A unique queue name that starts with `bp-` and the label. */
export function queueName(label: string, fifo = false): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}${fifo ? ".fifo" : ""}`;
}

/**
 * The URL that a queue of this name would have, built from the URL of a queue
 * that exists, for calls on a queue that doesn't.
 */
export function urlOfName(existingUrl: string, name: string): string {
  return existingUrl.replace(/[^/]+$/, name);
}

// Awaits a call that must fail and returns the error that AWS answered with,
// as the call threw it: an AwsError, of the class of the kind of the
// blueprint error that it matched. Throws any other error, such as an
// AwsNetworkError, and fails when the call succeeds.
export async function failure(promise: Promise<unknown>): Promise<AwsError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AwsError && !(error instanceof AwsNetworkError)) {
      return error;
    }
    throw error;
  }
  throw new Error("expected the call to fail, but it succeeded");
}

/** Every attribute of the queue, as GetQueueAttributes returns them. */
export async function attributes(url: string): Promise<Record<string, string>> {
  const { Attributes } = await sqs.getQueueAttributes({
    QueueUrl: url,
    AttributeNames: ["All"],
  });
  return (Attributes ?? {}) as Record<string, string>;
}

/**
 * Creates queues and deletes them when the test file ends. `create` records
 * the URL so that `destroyAll` deletes it.
 */
export function queues() {
  const urls: string[] = [];
  return {
    urls,
    async create(input: CreateQueueInput): Promise<string> {
      const { QueueUrl } = await sqs.createQueue(input);
      urls.push(QueueUrl);
      return QueueUrl;
    },
    track(url: string) {
      urls.push(url);
    },
    async destroyAll() {
      for (const url of urls) await destroy(url);
    },
  };
}

// Deletes a queue. Ignores a queue that doesn't exist.
export async function destroy(url: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await sqs.deleteQueue({ QueueUrl: url });
      return;
    } catch (error) {
      if (error instanceof AwsNotFoundError) return;
      if (error instanceof AwsUnavailableError && attempt < 5) {
        await sleep(2000);
        continue;
      }
      throw error;
    }
  }
}
