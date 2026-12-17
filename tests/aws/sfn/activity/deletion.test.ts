import { expect, test } from "vitest";
import {
  activityGone,
  client,
  definition,
  execution,
  missing,
  resources,
  until,
} from "../helpers.ts";

const { activity, machine, role, start } = resources();

test(
  "Deleting an activity invalidates outstanding task tokens and prevents scheduling",
  { tags: ["cost"] },
  async () => {
    const { activityArn } = await activity();
    const { stateMachineArn } = await machine(await role(), {
      definition: definition({
        Type: "Task",
        Resource: activityArn,
        TimeoutSeconds: 90,
        End: true,
      }),
    });
    const { executionArn } = await start({ stateMachineArn });
    const { taskToken } = await client.getActivityTask({ activityArn });
    expect(taskToken).toEqual(expect.any(String));
    await client.deleteActivity({ activityArn });
    await activityGone(activityArn);
    await missing(
      client.getActivityTask({ activityArn }),
      "ActivityDoesNotExist",
    );
    const token = { taskToken: taskToken! };
    await missing(
      client.sendTaskSuccess({ ...token, output: "42" }),
      "TaskDoesNotExist",
    );
    await missing(client.sendTaskHeartbeat(token), "TaskDoesNotExist");
    await missing(client.sendTaskFailure(token), "TaskDoesNotExist");
    await client.stopExecution({ executionArn });
    const { executionArn: next } = await start({ stateMachineArn });
    const outcome = await execution(next, "FAILED");
    expect(outcome.error).toBe("States.Runtime");
    expect(outcome.cause).toContain(
      "The activity " + activityArn + " does not exist.",
    );
    const { events } = await until(
      () => client.getExecutionHistory({ executionArn: next }),
      (h) => h.events.at(-1)?.type === "ExecutionFailed",
    );
    expect(events.map((event) => event.type)).toEqual([
      "ExecutionStarted",
      "TaskStateEntered",
      "ExecutionFailed",
    ]);
  },
);
