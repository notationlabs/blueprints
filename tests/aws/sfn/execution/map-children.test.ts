import { expect, test } from "vitest";
import { client, definition, execution, invalid, until } from "../helpers.ts";
import { distributed, maps } from "../maps.ts";

const launch = maps();

test(
  "Express Map children are readable by ARN but cannot be stopped, redriven or queried for history",
  { tags: ["cost"] },
  async () => {
    const child = { Type: "Pass", End: true };
    const {
      stateMachineArn,
      executionArn: parent,
      mapRunArn,
      roleArn,
    } = await launch(definition(distributed(child, {}, "EXPRESS")), "[1,2]");
    await execution(parent, "SUCCEEDED");
    const list = () =>
      client.listExecutions({ mapRunArn, statusFilter: "SUCCEEDED" });
    const { executions } = await until(list, (p) => p.executions.length === 2);
    const summary = executions[0];
    const { executionArn } = summary;
    const target = stateMachineArn + "/Orders";
    expect(summary).toMatchObject({
      mapRunArn,
      stateMachineArn: target,
      itemCount: 1,
      redriveCount: 0,
    });
    expect(executionArn).toBe(
      target.replace(":stateMachine:", ":express:") + ":" + summary.name,
    );
    const id = { executionArn };
    const done = await client.describeExecution(id);
    expect(done).toMatchObject({
      executionArn,
      name: summary.name,
      mapRunArn,
      stateMachineArn: target,
      status: "SUCCEEDED",
      input: expect.any(String),
      output: expect.any(String),
    });
    expect(done.output).toEqual(done.input);
    const snapshot = await client.describeStateMachineForExecution(id);
    expect(snapshot).toMatchObject({
      mapRunArn,
      stateMachineArn: target,
      label: "Orders",
      roleArn,
    });
    expect(JSON.parse(snapshot.definition)).toEqual({
      StartAt: "Run",
      States: { Run: child },
    });
    for (const call of [
      () => client.stopExecution(id),
      () => client.redriveExecution(id),
      () => client.getExecutionHistory(id),
      () => client.listMapRuns(id),
    ]) {
      await invalid(
        call(),
        "InvalidArn",
        "Invalid Arn: 'Resource type not valid in this context: express'",
      );
    }
  },
);

test(
  "Standard children expose batch size and redrive only through their parent",
  { tags: ["cost"] },
  async () => {
    const child = { Type: "Wait", Seconds: 35, End: true };
    const {
      stateMachineArn,
      executionArn: parent,
      mapRunArn,
      read,
    } = await launch(
      definition(distributed(child, { ItemBatcher: { MaxItemsPerBatch: 2 } })),
    );
    const list = () =>
      client.listExecutions({
        mapRunArn,
        redriveFilter: "NOT_REDRIVEN",
        statusFilter: "RUNNING",
      });
    const { executions } = await until(list, (p) => p.executions.length === 2);
    const batches = [];
    for (const summary of executions) {
      const { executionArn } = summary;
      expect(executionArn).toBe(
        stateMachineArn.replace(":stateMachine:", ":execution:") +
          "/Orders:" +
          summary.name,
      );
      expect(summary).toMatchObject({
        stateMachineArn: stateMachineArn + "/Orders",
        mapRunArn,
        itemCount: 2,
        redriveCount: 0,
      });
      const done = await client.describeExecution({ executionArn });
      expect(done).toMatchObject({
        mapRunArn,
        status: "RUNNING",
        name: summary.name,
      });
      expect(done).not.toHaveProperty("redriveCount");
      batches.push(JSON.parse(done.input!).Items);
      expect(
        await client.describeStateMachineForExecution({ executionArn }),
      ).toMatchObject({
        mapRunArn,
        label: "Orders",
        stateMachineArn: stateMachineArn + "/Orders",
      });
    }
    expect(batches).toEqual(
      expect.arrayContaining([
        [1, 2],
        [3, 4],
      ]),
    );
    expect(
      (await client.listExecutions({ mapRunArn, redriveFilter: "REDRIVEN" }))
        .executions,
    ).toEqual([]);
    expect(
      (
        await client.listExecutions({
          mapRunArn,
          statusFilter: "PENDING_REDRIVE",
        })
      ).executions,
    ).toEqual([]);
    await client.stopExecution({ executionArn: parent });
    await until(read, (x) => x.status === "ABORTED");
    const { executionArn } = executions[0];
    const closed = await execution(executionArn, "ABORTED");
    expect(closed.redriveStatus).toBe("REDRIVABLE_BY_MAP_RUN");
    await invalid(
      client.redriveExecution({ executionArn }),
      "ValidationException",
    );
    await client.updateMapRun({ mapRunArn, maxConcurrency: 1 });
    await until(read, (x) => x.maxConcurrency === 1);
    await client.redriveExecution({ executionArn: parent });
    const queued = await until(
      read,
      (x) => x.redriveCount === 1 && x.executionCounts.running === 1,
      20_000,
    );
    expect(queued.status).toBe("RUNNING");
    expect(queued.executionCounts.pendingRedrive).toBe(1);
    expect(queued.itemCounts.pendingRedrive).toBe(2);
    const pending = await until(
      () =>
        client.listExecutions({ mapRunArn, statusFilter: "PENDING_REDRIVE" }),
      (x) => x.executions.length === 1,
      15_000,
    );
    const waiting = pending.executions[0];
    expect(executions.map((x) => x.executionArn)).toContain(
      waiting.executionArn,
    );
    const detail = await client.describeExecution({
      executionArn: waiting.executionArn,
    });
    for (const child of [waiting, detail]) {
      expect(child).toMatchObject({
        mapRunArn,
        executionArn: waiting.executionArn,
        status: "PENDING_REDRIVE",
        redriveCount: 0,
      });
    }
    await client.updateMapRun({ mapRunArn, maxConcurrency: 2 });
    const redriven = await until(
      () =>
        client.listExecutions({
          mapRunArn,
          redriveFilter: "REDRIVEN",
          statusFilter: "RUNNING",
        }),
      (x) => x.executions.length === 2,
    );
    expect(redriven.executions.map((e) => e.executionArn).sort()).toEqual(
      executions.map((e) => e.executionArn).sort(),
    );
    for (const result of redriven.executions)
      expect(result).toMatchObject({
        mapRunArn,
        redriveCount: 1,
        redriveDate: expect.any(Date),
        itemCount: 2,
      });
    const resumed = await until(read, (x) => x.executionCounts.running === 2);
    expect(resumed.executionCounts.pendingRedrive).toBe(0);
    expect(resumed.itemCounts.pendingRedrive).toBe(0);
    await client.stopExecution({ executionArn: parent });
    await until(read, (x) => x.status === "ABORTED");
  },
);

test(
  "Redriving a failed Express child through its parent reuses the child ARN",
  { tags: ["cost"] },
  async () => {
    const child = { Type: "Fail", Error: "Rejected" };
    const { executionArn, mapRunArn, read } = await launch(
      definition(distributed(child, {}, "EXPRESS")),
      "[1]",
    );
    const children = () =>
      client.listExecutions({ mapRunArn, statusFilter: "FAILED" });
    await execution(executionArn, "FAILED");
    const first = await until(children, (x) => x.executions.length === 1);
    const id = { executionArn: first.executions[0].executionArn };
    const before = await client.describeExecution(id);
    expect(before).toMatchObject({
      ...id,
      mapRunArn,
      status: "FAILED",
      redriveStatus: "REDRIVABLE_BY_MAP_RUN",
    });

    await client.redriveExecution({ executionArn });
    const redriven = await until(
      read,
      (x) => x.redriveCount === 1 && x.status === "FAILED",
    );
    expect(redriven.executionCounts).toMatchObject({ failed: 1, total: 1 });
    await execution(executionArn, "FAILED");
    const history = await client.getExecutionHistory({ executionArn });
    expect(
      history.events.find((event) => event.type === "MapRunRedriven")
        ?.mapRunRedrivenEventDetails,
    ).toMatchObject({ mapRunArn, redriveCount: 1 });
    const after = await children();
    expect(after.executions).toHaveLength(1);
    expect(after.executions[0]).toMatchObject({ ...id, mapRunArn });
    const result = await client.describeExecution(id);
    expect(result).toMatchObject({ ...id, mapRunArn, status: "FAILED" });
    expect(result).not.toHaveProperty("redriveDate");
  },
);
