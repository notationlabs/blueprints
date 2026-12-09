import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, name } from "../helpers.ts";
import { fixtures, invalid, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("UpdateEventSourceMapping refuses a function that doesn't exist with InvalidParameterValueException 400 'Function does not exist', and the mapping keeps its function", async () => {
  const Role = await f.role("esm-upd-missing");
  const { FunctionName, FunctionArn } = await f.fn("esm-upd-missing", Role);
  const queue = await f.queue("esm-upd-missing");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
  });
  await waitState(UUID!, "Enabled");

  expectError(
    await failure(
      lambda.updateEventSourceMapping({
        UUID: UUID!,
        FunctionName: name("esm-none"),
      }),
    ),
    AwsInvalidInputError,
    invalid("Function does not exist"),
  );
  const read = await lambda.getEventSourceMapping({ UUID: UUID! });
  expect(read.FunctionArn).toBe(FunctionArn);
});
