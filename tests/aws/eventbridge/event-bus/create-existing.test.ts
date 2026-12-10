import { expect, test } from "vitest";
import { AwsAlreadyExistsError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, withoutMetadata } from "../helpers.ts";
import { busExists } from "./entries.ts";

const bus = buses();

test("creating a bus whose name exists is refused with ResourceAlreadyExistsException, with the same or different input, and the bus is unchanged", async () => {
  const { Name } = await bus("exists", { Description: "first" });
  const before = withoutMetadata(await eb.describeEventBus({ Name }));
  for (const input of [
    { Name, Description: "first" },
    { Name, Description: "second" },
  ]) {
    const error = await failure(eb.createEventBus(input));
    expectError(error, AwsAlreadyExistsError, busExists);
    expect(error.message).toBe(`Event bus ${Name} already exists.`);
  }
  expect(withoutMetadata(await eb.describeEventBus({ Name }))).toEqual(before);
});
