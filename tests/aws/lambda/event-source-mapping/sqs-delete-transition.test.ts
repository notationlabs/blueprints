import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, lambda } from "../helpers.ts";
import { fixtures, waitState } from "./sqs-helpers.ts";

const f = fixtures();

const deleteInUse = {
  code: "ResourceInUseException",
  status: 400,
  message: "Cannot delete the event source mapping because it is in use.",
};

// Asserts that DeleteEventSourceMapping of the mapping, whose State is
// `state`, is refused, and that the mapping is still in that State.
async function expectDeleteRefused(UUID: string, state: string) {
  expectError(
    await failure(lambda.deleteEventSourceMapping({ UUID })),
    AwsUnavailableError,
    deleteInUse,
  );
  expect((await lambda.getEventSourceMapping({ UUID })).State).toBe(state);
}

test("DeleteEventSourceMapping of a mapping that is Creating or Updating is refused with ResourceInUseException 400 'Cannot delete the event source mapping because it is in use.', and the mapping keeps its State", async () => {
  const Role = await f.role("esm-del-busy");
  const { FunctionName } = await f.fn("esm-del-busy", Role);
  const queue = await f.queue("esm-del-busy");

  const created = await f.mapping({
    EventSourceArn: queue.arn,
    FunctionName: FunctionName!,
  });
  const UUID = created.UUID!;
  expect(created.State).toBe("Creating");
  await expectDeleteRefused(UUID, "Creating");
  await waitState(UUID, "Enabled");

  const updated = await lambda.updateEventSourceMapping({
    UUID,
    ScalingConfig: { MaximumConcurrency: 5 },
  });
  expect(updated.State).toBe("Updating");
  await expectDeleteRefused(UUID, "Updating");
  await waitState(UUID, "Enabled");
});

test("DeleteEventSourceMapping of a mapping that is Enabling or Disabling is refused with ResourceInUseException 400 'Cannot delete the event source mapping because it is in use.', and the mapping keeps its State", async () => {
  const Role = await f.role("esm-del-toggle");
  const { FunctionName } = await f.fn("esm-del-toggle", Role);
  const queue = await f.queue("esm-del-toggle");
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
  await expectDeleteRefused(UUID!, "Enabling");
  await waitState(UUID!, "Enabled");

  const disabling = await lambda.updateEventSourceMapping({
    UUID: UUID!,
    Enabled: false,
  });
  expect(disabling.State).toBe("Disabling");
  await expectDeleteRefused(UUID!, "Disabling");
  await waitState(UUID!, "Disabled");
});
