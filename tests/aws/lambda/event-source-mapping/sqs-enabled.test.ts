import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda, withoutMetadata } from "../helpers.ts";
import { fixtures, updateInUse, waitState } from "./sqs-helpers.ts";

const f = fixtures();

test("CreateEventSourceMapping with Enabled false answers State Disabled at once, without Creating, and an update of a Disabled mapping applies at once without a transition", async () => {
  const Role = await f.role("esm-disabled");
  const { FunctionName } = await f.fn("esm-disabled", Role);
  const queue = await f.queue("esm-disabled");

  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });
  expect(created.State).toBe("Disabled");
  expect(created.StateTransitionReason).toBe("USER_INITIATED");
  const UUID = created.UUID!;
  expect((await lambda.getEventSourceMapping({ UUID })).State).toBe("Disabled");

  const updated = await lambda.updateEventSourceMapping({ UUID, BatchSize: 3 });
  expect(updated.State).toBe("Disabled");
  expect(updated.BatchSize).toBe(3);
  const read = withoutMetadata(await lambda.getEventSourceMapping({ UUID }));
  expect(read.State).toBe("Disabled");
  expect(read.BatchSize).toBe(3);
});

test("UpdateEventSourceMapping Enabled true goes Enabling then Enabled, Enabled false goes Disabling then Disabled, and an update while Enabling or Disabling is refused with ResourceInUseException", async () => {
  const Role = await f.role("esm-toggle");
  const { FunctionName } = await f.fn("esm-toggle", Role);
  const queue = await f.queue("esm-toggle");
  const { UUID } = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
    Enabled: false,
  });

  const enabling = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    Enabled: true,
  });
  expect(enabling.State).toBe("Enabling");
  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 5 }),
    ),
    AwsUnavailableError,
    updateInUse,
  );
  const enabled = await waitState(UUID!, "Enabled");
  console.log("Enabling:", JSON.stringify(enabled.seen));
  expect(enabled.seen.map((s) => s.State)).toEqual(["Enabling", "Enabled"]);
  expect(enabled.read.BatchSize).toBe(10);

  const disabling = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    Enabled: false,
  });
  expect(disabling.State).toBe("Disabling");
  expectError(
    await failure(
      lambda.updateEventSourceMapping({ UUID: UUID!, BatchSize: 5 }),
    ),
    AwsUnavailableError,
    updateInUse,
  );
  const disabled = await waitState(UUID!, "Disabled");
  console.log("Disabling:", JSON.stringify(disabled.seen));
  expect(disabled.seen.map((s) => s.State)).toEqual(["Disabling", "Disabled"]);
  expect(disabled.read.StateTransitionReason).toBe("USER_INITIATED");
});
