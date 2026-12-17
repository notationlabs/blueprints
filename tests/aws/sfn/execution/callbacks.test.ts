import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  badToken,
  client,
  definition,
  execution,
  failure,
  invalid,
  required,
  resources,
  until,
} from "../helpers.ts";

const { activity, machine, role, start } = resources();

async function schedule(settings: object = {}) {
  const { activityArn } = await activity();
  const { stateMachineArn } = await machine(await role(), {
    definition: definition({
      Type: "Task",
      Resource: activityArn,
      TimeoutSeconds: 40,
      ...settings,
      End: true,
    }),
  });
  const input = '{"job":3}';
  const { executionArn } = await start({ stateMachineArn, input });
  const history = () => client.getExecutionHistory({ executionArn });
  await until(history, (h) =>
    h.events.some((e) => e.type === "ActivityScheduled"),
  );
  const task = await client.getActivityTask({
    activityArn,
    workerName: "worker-3",
  });
  expect(task.input).toBe(input);
  expect(task.taskToken).toEqual(expect.any(String));
  return {
    activityArn,
    executionArn,
    input,
    history,
    taskToken: task.taskToken!,
  };
}

const callbacks = [
  (taskToken: string) => client.sendTaskSuccess({ taskToken, output: "{}" }),
  (taskToken: string) => client.sendTaskFailure({ taskToken }),
  (taskToken: string) => client.sendTaskHeartbeat({ taskToken }),
];

async function closed(taskToken: string) {
  for (const call of callbacks) {
    expectError(await failure(call(taskToken)), AwsPreconditionError, {
      code: "TaskTimedOut",
      status: 400,
    });
  }
}

test(
  "Heartbeats extend the deadline without adding events and success closes the token",
  { tags: ["cost"] },
  async () => {
    const { activityArn, executionArn, input, taskToken, history } =
      await schedule({ HeartbeatSeconds: 8 });
    const before = await until(history, (h) =>
      h.events.some((e) => e.type === "ActivityStarted"),
    );
    expect(
      before.events.find((e) => e.type === "ActivityScheduled")!
        .activityScheduledEventDetails,
    ).toMatchObject({
      resource: activityArn,
      input,
      heartbeatInSeconds: 8,
      timeoutInSeconds: 40,
    });
    expect(
      before.events.find((e) => e.type === "ActivityStarted")!
        .activityStartedEventDetails,
    ).toMatchObject({ workerName: "worker-3" });
    await sleep(4500);
    await client.sendTaskHeartbeat({ taskToken });
    await sleep(4500);
    expect((await history()).events).toEqual(before.events);
    await invalid(
      client.sendTaskSuccess({ taskToken, output: "not JSON" }),
      "InvalidOutput",
    );
    const output = '{"done":true}';
    await client.sendTaskSuccess({ taskToken, output });
    expect(await execution(executionArn, "SUCCEEDED")).toMatchObject({
      output,
    });
    expect(
      (await history()).events.find((e) => e.type === "ActivitySucceeded")!
        .activitySucceededEventDetails,
    ).toMatchObject({ output });
    await closed(taskToken);
  },
);

test(
  "Task failure stores the worker error in history and ends the execution",
  { tags: ["cost"] },
  async () => {
    const { taskToken, history, executionArn } = await schedule();
    const reason = { error: "Rejected", cause: "bad record" };
    await client.sendTaskFailure({ taskToken, ...reason });
    expect(await execution(executionArn, "FAILED")).toMatchObject(reason);
    expect(
      (await history()).events.find((e) => e.type === "ActivityFailed")!
        .activityFailedEventDetails,
    ).toMatchObject(reason);
    await closed(taskToken);
  },
);

test(
  "An unanswered heartbeat times out the task and invalidates late callbacks",
  { tags: ["cost"] },
  async () => {
    const { executionArn, taskToken, history } = await schedule({
      HeartbeatSeconds: 3,
    });
    const result = await execution(executionArn, "FAILED");
    expect(result.error).toBe("States.Timeout");
    expect(
      (await history()).events.some((e) => e.type === "ActivityTimedOut"),
    ).toBe(true);
    await closed(taskToken);
  },
);

test("Missing and malformed callback tokens are distinct from closed tokens", async () => {
  for (const call of callbacks) {
    await badToken(call("invalid"));
    await required(call(undefined as never), "taskToken");
  }
  await required(
    client.sendTaskSuccess({ taskToken: "invalid" } as never),
    "output",
  );
});
