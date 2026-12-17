import { expect, test } from "vitest";
import { stateMachineArn as arn } from "../../../../blueprints/aws/sfn/index.ts";
import {
  account,
  client,
  execution,
  invalid,
  missing,
  name,
  region,
  required,
  resources,
} from "../helpers.ts";

const { machine, role, start } = resources();

test(
  "Starts validate the workflow, execution name, JSON and UTF-8 payload size",
  { tags: ["cost"] },
  async () => {
    const owner = await account();
    const absent = arn({ region, account: owner, name: name() });
    const roleArn = await role();
    for (const type of ["STANDARD", "EXPRESS"] as const) {
      const { stateMachineArn } = await machine(roleArn, { type });
      const run =
        type === "STANDARD"
          ? start
          : (input: Parameters<typeof start>[0]) =>
              client.startSyncExecution(input);
      await missing(
        run({ stateMachineArn: absent }),
        "StateMachineDoesNotExist",
      );
      await missing(
        run({ stateMachineArn: stateMachineArn + ":99" }),
        "StateMachineDoesNotExist",
      );
      await required(run({} as never), "stateMachineArn");
      await invalid(run({ stateMachineArn: "invalid" }), "InvalidArn");
      await invalid(
        run({ stateMachineArn, name: name() + "?" }),
        "InvalidName",
      );
      await invalid(
        run({ stateMachineArn, name: "x".repeat(81) }),
        "ValidationException",
      );
      await invalid(
        run({ stateMachineArn, input: "not json" }),
        "InvalidExecutionInput",
      );
      const input = JSON.stringify("é".repeat(131071));
      expect(Buffer.byteLength(input)).toBe(262144);
      const request = { stateMachineArn, name: "x".repeat(80), input };
      const completed =
        type === "EXPRESS"
          ? await client.startSyncExecution(request)
          : await execution((await start(request)).executionArn, "SUCCEEDED");
      expect(completed.status).toBe("SUCCEEDED");
      expect(completed.output).toBe(input);
      await invalid(
        run({ stateMachineArn, input: input + " " }),
        "ValidationException",
      );
    }
  },
);

test(
  "Missing executions, malformed identifiers and empty list selectors report distinct errors",
  { tags: ["cost"] },
  async () => {
    const prefix = "arn:aws:states:" + region + ":" + (await account()) + ":";
    const n = name();
    const executionArn = prefix + "execution:" + n + ":missing";
    for (const call of [
      (executionArn: string) => client.describeExecution({ executionArn }),
      (executionArn: string) =>
        client.describeStateMachineForExecution({ executionArn }),
      (executionArn: string) => client.stopExecution({ executionArn }),
      (executionArn: string) => client.getExecutionHistory({ executionArn }),
      (executionArn: string) => client.redriveExecution({ executionArn }),
    ]) {
      await missing(call(executionArn), "ExecutionDoesNotExist");
      await required(call(undefined as never), "executionArn");
      await invalid(call("invalid"), "InvalidArn");
    }
    const stateMachineArn = prefix + "stateMachine:" + n;
    await missing(
      client.listExecutions({ stateMachineArn }),
      "StateMachineDoesNotExist",
    );
    await invalid(
      client.listExecutions({ stateMachineArn: "invalid" }),
      "InvalidArn",
    );
    const mapRunArn =
      prefix + "mapRun:" + n + "/Orders:de84c96b-84fa-4cb2-9640-910eeb84a351";
    await missing(client.listExecutions({ mapRunArn }), "ResourceNotFound");
    for (const input of [{}, { stateMachineArn, mapRunArn }]) {
      await invalid(
        client.listExecutions(input as never),
        "ValidationException",
        "Must provide a StateMachine ARN or MapRun ARN",
      );
    }
  },
);
