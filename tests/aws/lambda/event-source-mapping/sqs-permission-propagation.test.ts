import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { iam } from "../../iam/helpers.ts";
import { failure, lambda } from "../helpers.ts";
import { fixtures, invalid, NO_RECEIVE, SQS_POLLING } from "./sqs-helpers.ts";

const f = fixtures();

test("CreateEventSourceMapping's refusal of a function whose role can't receive the queue's messages clears once the role is given the polling permissions: a retry with backoff creates the mapping", async () => {
  const Role = await f.bareRole("esm-grant");
  const { FunctionName } = await f.fn("esm-grant", Role);
  const queue = await f.queue("esm-grant");
  const create = () =>
    lambda.createEventSourceMapping({
      EventSourceArn: queue.arn,
      FunctionName: FunctionName!,
    });
  expectError(await failure(create()), AwsInvalidInputError, {
    kind: "invalid input",
    ...invalid(NO_RECEIVE),
  });

  await iam.putRolePolicy({
    RoleName: Role.split("/").pop()!,
    PolicyName: "granted",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [SQS_POLLING],
    }),
  });
  // Retries, waiting 2, 4, 8 and then 10 seconds between tries, for up to
  // five minutes.
  const start = Date.now();
  let outcome: unknown;
  for (let wait = 2000; ; wait = Math.min(wait * 2, 10_000)) {
    try {
      outcome = await create();
    } catch (error) {
      if (!(error instanceof AwsError)) throw error;
      outcome = error;
    }
    const refused =
      outcome instanceof AwsError && outcome.message === NO_RECEIVE;
    if (!refused || Date.now() - start > 300_000) break;
    await sleep(wait);
  }
  console.log(`ReceiveMessage refusal cleared after ${Date.now() - start}ms`);
  expect(outcome).not.toBeInstanceOf(Error);
  const { UUID, EventSourceArn } = outcome as {
    UUID: string;
    EventSourceArn: string;
  };
  f.mapping.track(UUID);
  expect(EventSourceArn).toBe(queue.arn);
});
