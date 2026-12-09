import { setTimeout as sleep } from "node:timers/promises";
import { SQS } from "@aws-sdk/client-sqs";
import { afterAll } from "vitest";
import {
  AwsError,
  type CreateEventSourceMappingInput,
} from "../../../../blueprints/aws/lambda/index.ts";
import {
  functions,
  lambda,
  name,
  region,
  roles,
  sdk,
  waitReady,
} from "../helpers.ts";

export const sqs = new SQS({ region });

// The statement that lets a function's role poll every queue of the account.
export const SQS_POLLING = {
  Effect: "Allow",
  Action: ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"],
  Resource: "*",
};

// Registers an afterAll that deletes every queue that the returned function
// creates. The returned function creates a queue and returns its URL and ARN.
export function queues() {
  const urls: string[] = [];
  afterAll(async () => {
    for (const QueueUrl of urls) {
      await sqs.deleteQueue({ QueueUrl }).catch(() => {});
    }
  });
  return async (label: string) => {
    const { QueueUrl } = await sqs.createQueue({ QueueName: name(label) });
    urls.push(QueueUrl!);
    const { Attributes } = await sqs.getQueueAttributes({
      QueueUrl,
      AttributeNames: ["QueueArn"],
    });
    return { url: QueueUrl!, arn: Attributes!.QueueArn! };
  };
}

// The message of the refusal that Lambda answers while the role can't yet be
// seen to allow the polling calls, such as for a role that IAM has just
// changed.
export const NO_RECEIVE =
  "The function execution role does not have permissions to call ReceiveMessage on SQS";

// Registers an afterAll that deletes every mapping that the returned function
// creates. The returned function calls CreateEventSourceMapping, retrying
// for up to two minutes while Lambda doesn't yet see the role's permissions.
export function mappings() {
  const uuids: string[] = [];
  afterAll(async () => {
    for (const UUID of uuids) await destroyMapping(UUID);
  }, 600_000);
  const create = async (input: CreateEventSourceMappingInput) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const created = await lambda.createEventSourceMapping(input);
        uuids.push(created.UUID!);
        return created;
      } catch (error) {
        if (
          attempt < 40 &&
          error instanceof AwsError &&
          error.message === NO_RECEIVE
        ) {
          await sleep(3000);
          continue;
        }
        throw error;
      }
    }
  };
  // Deletes the mapping after the file's tests, for a mapping that a test
  // creates itself.
  create.track = (UUID: string) => uuids.push(UUID);
  return create;
}

// The helpers of a test file, each of which deletes what it creates after
// the file's tests: `role` creates a role that can poll queues, `fn` a
// function with a role, waiting until it is ready, `queue` a queue, and
// `mapping` a mapping.
export function fixtures() {
  const role = roles();
  const createFunction = functions();
  const queue = queues();
  const mapping = mappings();
  return {
    role: (label: string) => role(label, [SQS_POLLING]),
    bareRole: (label: string) => role(label),
    async fn(label: string, Role: string) {
      const created = await createFunction(label, Role);
      await waitReady(created.FunctionName!);
      return created;
    },
    queue,
    mapping,
  };
}

// Polls GetEventSourceMapping until the mapping's State is `state`, and
// returns the states it saw, in order, with the milliseconds since the start
// at which it first saw each.
export async function waitState(
  UUID: string,
  state: string,
  timeoutMs = 300_000,
) {
  const start = Date.now();
  const seen: Array<{ State: string; ms: number }> = [];
  for (;;) {
    const read = await lambda.getEventSourceMapping({ UUID });
    if (seen.at(-1)?.State !== read.State) {
      seen.push({ State: read.State!, ms: Date.now() - start });
    }
    if (read.State === state) return { read, seen };
    if (Date.now() - start > timeoutMs) {
      throw new Error(`mapping not ${state}: ${JSON.stringify(seen)}`);
    }
    await sleep(500);
  }
}

// Polls GetEventSourceMapping until it answers not found, and returns the
// states it saw before, with the milliseconds since the start.
export async function waitGone(UUID: string, timeoutMs = 300_000) {
  const start = Date.now();
  const seen: Array<{ State: string; ms: number }> = [];
  for (;;) {
    try {
      const read = await sdk.getEventSourceMapping({ UUID });
      if (seen.at(-1)?.State !== read.State) {
        seen.push({ State: read.State!, ms: Date.now() - start });
      }
    } catch (error) {
      if ((error as { name?: string }).name === "ResourceNotFoundException") {
        return { seen, ms: Date.now() - start };
      }
      throw error;
    }
    if (Date.now() - start > timeoutMs) {
      throw new Error(`mapping not deleted: ${JSON.stringify(seen)}`);
    }
    await sleep(1000);
  }
}

// Deletes a mapping and waits until it is gone, ignoring one that doesn't
// exist, and retrying while it is in a state that refuses the deletion.
export async function destroyMapping(UUID: string): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await sdk.deleteEventSourceMapping({ UUID });
      break;
    } catch (error) {
      const code = (error as { name?: string }).name;
      if (code === "ResourceNotFoundException") return;
      if (code === "ResourceInUseException") {
        const read = await sdk.getEventSourceMapping({ UUID }).catch(() => {});
        if (!read || read.State === "Deleting") break;
      }
      if (
        (code === "ResourceInUseException" ||
          code === "TooManyRequestsException") &&
        attempt < 60
      ) {
        await sleep(3000);
        continue;
      }
      throw error;
    }
  }
  await waitGone(UUID).catch(() => {});
}

// The answer to an update of a mapping whose State is a transition, such as
// Creating, Updating, Enabling, Disabling or Deleting.
export const updateInUse = {
  code: "ResourceInUseException",
  status: 400,
  message: "Cannot update the event source mapping because it is in use.",
};

// The answer to Lambda's own checks of a value, such as a field that SQS
// mappings don't have.
export const invalid = (message: string) => ({
  code: "InvalidParameterValueException",
  status: 400,
  message,
});

// The answer to a value that the API's model refuses, such as one out of its
// range, which comes before Lambda's own checks.
export const validation = (message: string) => ({
  code: "ValidationException",
  status: 400,
  message,
});
