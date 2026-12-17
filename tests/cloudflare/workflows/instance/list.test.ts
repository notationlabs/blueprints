import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { account, billable, invalid, workflows } from "../helpers.ts";
import { timestamp, until } from "../fixtures.ts";
import { instance, ready, status, waiting } from "./helpers.ts";

test(
  "instance pages support cursors, direction, page numbers, status and UTC bounds",
  billable,
  async () => {
    const { at, result } = await ready();
    const empty = await workflows.listInstances(at);
    expect(empty).toEqual({
      result: [],
      result_info: { count: 0, total_count: 0, per_page: 50 },
    });
    const first = instance(at, "first"),
      middle = instance(at, "middle"),
      last = instance(at, "last");
    await workflows.createInstance(first);
    await status(first, "complete");
    await workflows.createInstance({ ...middle, params: { wait: true } });
    await waiting(middle);
    await delay(1100);
    await workflows.createInstance(last);
    await status(last, "complete");
    const all = await until(
      () => workflows.listInstances(at),
      (p) =>
        p.result.length === 3 &&
        p.result.filter((i) => i.status === "complete").length === 2,
    );
    expect(all.result_info).toEqual({ count: 3, per_page: 50, total_count: 3 });
    expect(all.result.map((i) => i.id)).toEqual(["last", "middle", "first"]);
    for (const row of all.result) {
      expect(row).toMatchObject({
        trigger: { source: "api" },
        trigger_source: "api",
        version_id: result.version_id,
        workflow_id: result.id,
        created_on: timestamp,
        modified_on: timestamp,
        started_on: timestamp,
        ended_on: row.id === "middle" ? null : timestamp,
      });
    }
    const page = await workflows.listInstances({ ...at, per_page: 2 });
    expect(page.result_info).toEqual({
      count: 2,
      cursor: expect.any(String),
      per_page: 2,
      total_count: 3,
    });
    expect(page.result).toEqual(all.result.slice(0, 2));
    const next = await workflows.listInstances({
      ...at,
      per_page: 2,
      cursor: page.result_info.cursor,
    });
    expect(next.result_info).toEqual({ count: 1, per_page: 2, total_count: 3 });
    expect(next.result).toEqual(all.result.slice(2));
    expect(
      (await workflows.listInstances({ ...at, per_page: 2, page: 2 })).result,
    ).toEqual(next.result);
    expect(
      (await workflows.listInstances({ ...at, direction: "desc" })).result,
    ).toEqual(all.result);
    const ascending = await workflows.listInstances({
      ...at,
      direction: "asc",
      per_page: 1,
    });
    expect(ascending.result).toEqual([all.result[2]]);
    expect(
      (
        await workflows.listInstances({
          ...at,
          direction: "asc",
          per_page: 2,
          cursor: ascending.result_info.cursor,
        })
      ).result,
    ).toEqual([all.result[1], all.result[0]]);
    const complete = await workflows.listInstances({
      ...at,
      status: "complete",
    });
    expect(complete.result.map((i) => i.id)).toEqual(["last", "first"]);
    expect(complete.result_info.total_count).toBe(2);
    const between = (a: string, b: string) =>
      new Date((Date.parse(a) + Date.parse(b)) / 2).toISOString();
    const date_start = between(
      all.result[2].created_on,
      all.result[1].created_on,
    );
    const date_end = between(
      all.result[1].created_on,
      all.result[0].created_on,
    );
    expect(
      (
        await workflows.listInstances({ ...at, date_start, date_end })
      ).result.map((i) => i.id),
    ).toEqual(["middle"]);
    await invalid(
      workflows.listInstances({
        ...at,
        page: 1,
        cursor: page.result_info.cursor,
      }),
    );
    for (const query of [
      { page: 0 },
      { per_page: 101 },
      { direction: "bad" },
      { status: "bad" },
      { date_start: "today" },
      { date_end: "tomorrow" },
    ]) {
      await invalid(workflows.listInstances({ ...at, ...query } as never));
    }
    const summary = await until(
      () => workflows.getWorkflow(at),
      (w) => w.instances.complete === 2,
    );
    expect(summary.triggered_on).toEqual(all.result[0].created_on);
    expect(summary.instances[all.result[1].status]).toBe(1);
    expect(
      (await workflows.listWorkflows({ ...account, search: at.workflow_name }))
        .result,
    ).toEqual([summary]);
  },
);
