import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { billable, invalid, workflows } from "../helpers.ts";
import { program, definition, until } from "../fixtures.ts";
import { cleanInstances, gone, instance, status } from "./helpers.ts";

test(
  "a cron launch uses the planned minute for its ID and passes schedule metadata to the Worker",
  billable,
  async () => {
    const { input, at } = await definition(program("return event.schedule;"));
    // Match just this UTC minute, day and month so a delayed cleanup cannot launch more runs today.
    const scheduledTime = (Math.floor(Date.now() / 60000) + 2) * 60000;
    const d = new Date(scheduledTime);
    const cron = [
      d.getUTCMinutes(),
      d.getUTCHours(),
      d.getUTCDate(),
      d.getUTCMonth() + 1,
      "*",
    ].join(" ");
    const created = await workflows.putWorkflow({
      ...input,
      schedules: [{ cron }],
    });
    cleanInstances(at);
    const id = cron + "-" + scheduledTime;
    expect((await workflows.getWorkflow(at)).schedules).toEqual([
      { cron, next_instance: id },
    ]);
    await delay(Math.max(0, scheduledTime - Date.now()));
    const page = await until(
      () => workflows.listInstances(at),
      (p) => p.result.length > 0,
      150000,
      4000,
    );
    expect(page.result).toMatchObject([
      {
        id,
        trigger_source: "cron",
        trigger: { source: "cron" },
        version_id: created.version_id,
      },
    ]);
    const detail = await status(instance(at, id), "complete");
    expect(detail).toMatchObject({
      params: {},
      trigger: { source: "cron" },
      schedule: { cron, scheduledTime: expect.any(Number) },
    });
    expect(detail.output).toEqual(detail.schedule);
    expect(detail.schedule!.scheduledTime).toBeGreaterThanOrEqual(
      scheduledTime,
    );
    expect(detail.schedule!.scheduledTime).toBeLessThanOrEqual(
      Date.parse(detail.end!),
    );
    expect(await workflows.terminateInstances({ ...at, body: [id] })).toEqual({
      status: "ok",
      instancesTerminated: 0,
    });
    await invalid(workflows.deleteInstances({ ...at, instances: [id] }));
    const target = instance(at, id);
    expect((await workflows.deleteInstance(target)).instanceId).toEqual(id);
    await gone(target);
    const next = await until(
      () => workflows.getWorkflow(at),
      (workflow) => workflow.schedules?.[0].next_instance !== id,
      180000,
      5000,
    );
    expect(next.schedules).toMatchObject([
      { cron, next_instance: expect.any(String) },
    ]);
    const advertised = next.schedules![0].next_instance;
    expect(advertised.startsWith(cron + "-")).toBe(true);
    expect(Number(advertised.slice(cron.length + 1))).toBeGreaterThan(
      scheduledTime,
    );
    await workflows.putWorkflow(input);
    expect(await workflows.getWorkflow(at)).not.toHaveProperty("schedules");
  },
);
