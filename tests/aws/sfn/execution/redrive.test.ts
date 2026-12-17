import { expect, test } from "vitest";
import {
  client,
  execution,
  fail,
  invalid,
  name,
  pass,
  resources,
  until,
} from "../helpers.ts";

const { role, machine, start, update } = resources();

test(
  "The last ten successful redrive tokens replay their own dates before eviction",
  { tags: ["cost"] },
  async () => {
    const { stateMachineArn } = await machine(await role(), {
      definition: fail,
    });
    const { executionArn } = await start({ stateMachineArn });
    const read = () => client.describeExecution({ executionArn });
    const original = await execution(executionArn, "FAILED");
    expect(original).toMatchObject({
      error: "TestError",
      cause: "Test failure",
      redriveStatus: "REDRIVABLE",
    });
    const meta = await client.describeExecution({
      executionArn,
      includedData: "METADATA_ONLY",
    });
    for (const key of ["error", "cause", "input", "inputDetails"])
      expect(meta).not.toHaveProperty(key);
    await update({ stateMachineArn, definition: pass });
    const tokens = Array.from({ length: 11 }, () => name());
    async function attempt(clientToken: string, count: number) {
      const { redriveDate } = await client.redriveExecution({
        executionArn,
        clientToken,
      });
      const after = await until(
        read,
        (x) => x.status === "FAILED" && x.redriveCount === count,
      );
      expect(after).toMatchObject({
        redriveDate,
        error: "TestError",
        cause: "Test failure",
        startDate: original.startDate,
      });
      return redriveDate;
    }
    for (const clientToken of ["bad token", "x".repeat(65)])
      await invalid(
        client.redriveExecution({ executionArn, clientToken }),
        "ValidationException",
      );
    const first = await attempt(tokens[0], 1);
    const second = await attempt(tokens[1], 2);
    for (let i = 2; i < 10; i++) await attempt(tokens[i], i + 1);
    expect(
      (await client.redriveExecution({ executionArn, clientToken: tokens[0] }))
        .redriveDate,
    ).toEqual(first);
    await attempt(tokens[10], 11);
    expect(
      (await client.redriveExecution({ executionArn, clientToken: tokens[1] }))
        .redriveDate,
    ).toEqual(second);
    const last = await attempt(tokens[0], 12);
    expect(last!.getTime()).toBeGreaterThan(first!.getTime());
    expect(
      (await client.describeStateMachineForExecution({ executionArn }))
        .definition,
    ).toBe(fail);
  },
);

test(
  "Timeout leaves an execution eligible to restart without rerunning successful states",
  { tags: ["cost"] },
  async () => {
    const definition = JSON.stringify({
      StartAt: "Ready",
      TimeoutSeconds: 2,
      States: {
        Ready: { Type: "Pass", Result: "done", Next: "Pause" },
        Pause: { Type: "Wait", Seconds: 10, End: true },
      },
    });
    const { stateMachineArn } = await machine(await role(), { definition });
    const { executionArn } = await start({ stateMachineArn });
    const id = { executionArn };
    const timedOut = await execution(executionArn, "TIMED_OUT");
    expect(timedOut).toMatchObject({
      redriveStatus: "REDRIVABLE",
      redriveCount: 0,
    });
    const { redriveDate } = await client.redriveExecution(id);
    const retried = await until(
      () => client.describeExecution(id),
      (x) => x.status === "TIMED_OUT" && x.redriveCount === 1,
    );
    expect(retried.redriveDate).toEqual(redriveDate);
    const { events } = await client.getExecutionHistory(id);
    expect(events.filter((e) => e.type === "PassStateEntered")).toHaveLength(1);
    expect(events.filter((e) => e.type === "ExecutionTimedOut")).toHaveLength(
      2,
    );
    expect(events.filter((e) => e.type === "ExecutionRedriven")).toHaveLength(
      1,
    );
  },
);
