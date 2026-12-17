import { matchError } from "@notation/blueprints-core";
import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import { client, definition, resources } from "../helpers.ts";

const { machine, role, publish, update } = resources();

test("Concurrent publication and deletion can both return retryable HTTP 400 conflicts", async () => {
  const { stateMachineArn } = await machine(await role());
  const id = { stateMachineArn };
  const operations = Array.from({ length: 4 }, () => [
    "publish",
    "delete",
  ]).flat();
  // Establish the connections first so setup does not serialize the writes.
  await Promise.all(operations.map(() => client.describeStateMachine(id)));
  const conflicts = new Set<string>();
  for (let round = 0; round < 6 && conflicts.size < 2; round++) {
    const { stateMachineVersionArn } = await publish(id);
    await update({
      ...id,
      definition: definition({ Type: "Pass", Result: round, End: true }),
    });
    const results = await Promise.allSettled(
      operations.map((operation) =>
        operation === "publish"
          ? publish(id)
          : client.deleteStateMachineVersion({ stateMachineVersionArn }),
      ),
    );
    for (const [i, result] of results.entries()) {
      if (result.status === "fulfilled") continue;
      const operation = operations[i];
      expectError(result.reason, AwsUnavailableError, {
        code: "ConflictException",
        status: 400,
        message: `Failed to ${operation} version because of {article}concurrent {requests}`,
      });
      expect(matchError(result.reason)).toMatchObject({ kind: "retry" });
      conflicts.add(operation);
    }
  }
  expect(conflicts).toEqual(new Set(["publish", "delete"]));
});
