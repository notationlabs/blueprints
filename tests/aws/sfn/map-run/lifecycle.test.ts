import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  badToken,
  client,
  definition,
  execution,
  failure,
  invalid,
  missing,
  name,
  region,
  required,
  until,
} from "../helpers.ts";
import { distributed, maps } from "../maps.ts";

const launch = maps();

test(
  "Partial updates keep omitted settings and an aborted batched run retains edits on redrive",
  { tags: ["cost"] },
  async () => {
    const child = { Type: "Wait", Seconds: 35, End: true };
    const workflow = definition(
      distributed(child, {
        MaxConcurrency: 1,
        ItemBatcher: { MaxItemsPerBatch: 2 },
      }),
    );
    const { stateMachineArn, executionArn, mapRunArn, list, read } =
      await launch(workflow);
    const id = { mapRunArn };
    const initial = await until(
      read,
      (x) => x.status === "RUNNING" && x.executionCounts.running === 1,
    );
    const { startDate } = initial;
    expect(
      mapRunArn.startsWith(
        stateMachineArn.replace(":stateMachine:", ":mapRun:") + "/Orders:",
      ),
    ).toBe(true);
    expect(initial).toMatchObject({
      ...id,
      executionArn,
      maxConcurrency: 1,
      toleratedFailureCount: 0,
      toleratedFailurePercentage: 0,
      redriveCount: 0,
    });
    expect(initial).not.toHaveProperty("stopDate");
    expect(initial).not.toHaveProperty("redriveDate");
    const summary = {
      ...id,
      executionArn,
      stateMachineArn: stateMachineArn + "/Orders",
      startDate,
    };
    expect((await list()).mapRuns).toEqual([summary]);
    const empty = await invalid(
      client.updateMapRun(id as never),
      "ValidationException",
      "Either the max concurrency, the tolerated failure count, or the tolerated failure percentage must be specified",
    );
    expect(empty.cause).toMatchObject({ reason: "MISSING_REQUIRED_PARAMETER" });
    for (const extra of [
      { maxConcurrency: -1 },
      { toleratedFailureCount: -1 },
      { toleratedFailurePercentage: 101 },
      { toleratedFailurePercentage: -1 },
    ]) {
      await invalid(
        client.updateMapRun({ ...id, ...extra }),
        "ValidationException",
      );
    }
    let current = {
      maxConcurrency: 1,
      toleratedFailureCount: 0,
      toleratedFailurePercentage: 0,
    };
    for (const change of [
      { maxConcurrency: 10001 },
      { toleratedFailureCount: 3 },
      { toleratedFailurePercentage: 12.5 },
      { maxConcurrency: 2 },
      {
        maxConcurrency: 0,
        toleratedFailurePercentage: 0,
        toleratedFailureCount: 0,
      },
    ]) {
      await client.updateMapRun({ ...id, ...change });
      current = { ...current, ...change };
      const now = await until(
        read,
        (x) =>
          x.maxConcurrency === current.maxConcurrency &&
          x.toleratedFailureCount === current.toleratedFailureCount &&
          x.toleratedFailurePercentage === current.toleratedFailurePercentage,
      );
      expect(now).toMatchObject({
        ...id,
        executionArn,
        status: "RUNNING",
        startDate,
        ...current,
      });
    }
    await until(read, (x) => x.executionCounts.running === 2);
    const parent = { executionArn };
    await client.stopExecution(parent);
    const aborted = await until(read, (x) => x.status === "ABORTED");
    expect(aborted).toMatchObject({
      ...id,
      executionArn,
      startDate,
      stopDate: expect.any(Date),
      redriveCount: 0,
      itemCounts: { total: 4, aborted: 4, running: 0, resultsWritten: 4 },
      executionCounts: { total: 2, aborted: 2, running: 0, resultsWritten: 2 },
    });
    expect((await until(list, (x) => !!x.mapRuns[0].stopDate)).mapRuns).toEqual(
      [{ ...summary, stopDate: aborted.stopDate }],
    );
    await execution(executionArn, "ABORTED");
    await client.updateMapRun({ ...id, maxConcurrency: 3 });
    expect((await read()).maxConcurrency).toBe(3);
    await client.redriveExecution(parent);
    const again = await until(
      read,
      (x) => x.redriveCount === 1 && x.status === "RUNNING",
    );
    expect(again).toMatchObject({
      ...id,
      executionArn,
      startDate,
      redriveDate: expect.any(Date),
      maxConcurrency: 3,
    });
    expect(again).not.toHaveProperty("stopDate");
    expect((await list()).mapRuns).toEqual([summary]);
    await client.stopExecution(parent);
    await until(read, (x) => x.status === "ABORTED");
  },
);

test(
  "Successful runs report defaults, child totals and a terminal update refusal",
  { tags: ["cost"] },
  async () => {
    const { mapRunArn, read, executionArn } = await launch(
      definition(distributed({ Type: "Pass", End: true })),
    );
    await execution(executionArn, "SUCCEEDED");
    const done = await until(read, (x) => x.status === "SUCCEEDED");
    const counts = {
      pending: 0,
      running: 0,
      succeeded: 4,
      failed: 0,
      timedOut: 0,
      aborted: 0,
      total: 4,
      resultsWritten: 4,
      failuresNotRedrivable: 0,
      pendingRedrive: 0,
    };
    expect(done).toMatchObject({
      mapRunArn,
      executionArn,
      stopDate: expect.any(Date),
      redriveCount: 0,
      maxConcurrency: 2147483647,
      toleratedFailureCount: 0,
      toleratedFailurePercentage: 0,
      itemCounts: counts,
      executionCounts: counts,
    });
    const error = await failure(
      client.updateMapRun({ mapRunArn, maxConcurrency: 2 }),
    );
    expectError(error, AwsPreconditionError, {
      code: "ValidationException",
      status: 400,
      message: "Cannot update completed MapRun " + mapRunArn,
    });
    expect(error.cause).toMatchObject({
      reason: "CANNOT_UPDATE_COMPLETED_MAP_RUN",
    });
  },
);

test(
  "Failed runs keep counts for each child and accept a new failure threshold before redrive",
  { tags: ["cost"] },
  async () => {
    const { mapRunArn, executionArn, read } = await launch(
      definition(
        distributed({ Type: "Fail", Error: "bad" }, { MaxConcurrency: 1 }),
      ),
      "[1]",
    );
    expect(await execution(executionArn, "FAILED")).toMatchObject({
      error: "States.ExceedToleratedFailureThreshold",
    });
    const failed = await until(read, (x) => x.status === "FAILED");
    expect(failed).toMatchObject({
      itemCounts: { failed: 1, total: 1 },
      executionCounts: { failed: 1, total: 1 },
      redriveCount: 0,
    });
    await client.updateMapRun({ mapRunArn, toleratedFailureCount: 1 });
    expect((await read()).toleratedFailureCount).toBe(1);
    await client.redriveExecution({ executionArn });
    const after = await until(
      read,
      (x) => x.redriveCount === 1 && x.status !== "RUNNING",
    );
    expect(after).toMatchObject({
      mapRunArn,
      status: "SUCCEEDED",
      toleratedFailureCount: 1,
      executionCounts: { total: 1, failed: 1 },
      redriveDate: expect.any(Date),
    });
    await execution(executionArn, "SUCCEEDED");
  },
);

test(
  "Multiple Map states appear on separate list pages and history points to each Map Run",
  { tags: ["cost"] },
  async () => {
    const map = distributed({ Type: "Pass", End: true });
    const { End, ...first } = map;
    const workflow = JSON.stringify({
      StartAt: "First",
      States: {
        First: { ...first, Next: "Second" },
        Second: {
          ...map,
          Label: "Next",
          ItemProcessor: {
            ...map.ItemProcessor,
            StartAt: "Finish",
            States: { Finish: { Type: "Pass", End: true } },
          },
        },
      },
    });
    const { executionArn, stateMachineArn, list } = await launch(
      workflow,
      "[1]",
    );
    await execution(executionArn, "SUCCEEDED");
    const id = { executionArn };
    const { mapRuns } = await until(
      list,
      (page) =>
        page.mapRuns.length === 2 && page.mapRuns.every((x) => !!x.stopDate),
    );
    expect(mapRuns.map((r) => r.stateMachineArn)).toEqual([
      stateMachineArn + "/Orders",
      stateMachineArn + "/Next",
    ]);
    const page = await client.listMapRuns({ ...id, maxResults: 1 });
    expect(page.mapRuns).toEqual(mapRuns.slice(0, 1));
    expect(page.nextToken).toEqual(expect.any(String));
    const last = await client.listMapRuns({
      ...id,
      maxResults: 1,
      nextToken: page.nextToken,
    });
    expect(last.mapRuns).toEqual(mapRuns.slice(1));
    expect(last).not.toHaveProperty("nextToken");
    const history = await client.getExecutionHistory(id);
    expect(
      history.events
        .filter((x) => x.type === "MapRunStarted")
        .map((x) => x.mapRunStartedEventDetails!.mapRunArn),
    ).toEqual(mapRuns.map((r) => r.mapRunArn));
    await badToken(client.listMapRuns({ ...id, nextToken: "invalid" }));
    for (const maxResults of [-1, 1001])
      await invalid(
        client.listMapRuns({ ...id, maxResults }),
        "ValidationException",
      );
  },
);

test("Missing parent and run ARNs have different errors from invalid ARNs", async () => {
  const prefix = "arn:aws:states:" + region + ":" + (await account()) + ":";
  const n = name();
  const executionArn = prefix + "execution:" + n + ":missing";
  await missing(client.listMapRuns({ executionArn }), "ExecutionDoesNotExist");
  await invalid(client.listMapRuns({ executionArn: "invalid" }), "InvalidArn");
  await required(client.listMapRuns({} as never), "executionArn");
  for (const call of [
    (mapRunArn: string) => client.describeMapRun({ mapRunArn }),
    (mapRunArn: string) =>
      client.updateMapRun({ mapRunArn, maxConcurrency: 2 }),
  ]) {
    await missing(
      call(
        prefix + "mapRun:" + n + "/Orders:de84c96b-84fa-4cb2-9640-910eeb84a351",
      ),
      "ResourceNotFound",
    );
    await invalid(call("invalid"), "InvalidArn");
    await required(call(undefined as never), "mapRunArn");
  }
});
