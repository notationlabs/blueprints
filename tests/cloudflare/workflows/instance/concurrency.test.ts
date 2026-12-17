import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { until } from "../fixtures.ts";
import { instance, ready, status, waiting } from "./helpers.ts";

test(
  "a queued run starts after pausing an active event wait and matches date bounds by creation time",
  billable,
  async () => {
    const { at } = await ready({ concurrency: { limit: 1 } });
    const blocked = instance(at, "waiting"),
      second = instance(at, "second");
    await workflows.createInstance({ ...blocked, params: { wait: true } });
    const pending = await waiting(blocked);
    expect(pending.status).toBe("running");
    await workflows.createInstance(second);
    expect(await workflows.getInstance(second)).toMatchObject({
      status: "queued",
      start: null,
    });
    await delay(3000);
    expect(await workflows.getInstance(blocked)).toMatchObject({
      status: "running",
      steps: pending.steps,
    });
    expect(await workflows.getInstance(second)).toMatchObject({
      status: "queued",
      start: null,
    });
    const pause = await workflows.changeInstanceStatus({
      ...blocked,
      status: "pause",
    });
    await status(blocked, "paused");
    const done = await status(second, "complete");
    expect(done.output).toMatchObject({ id: second.instance_id });
    expect(Date.parse(done.start!)).toBeGreaterThanOrEqual(
      Date.parse(pause.timestamp),
    );
    // A bound inside the queue delay separates creation from execution.
    const row = await until(
      async () =>
        (await workflows.listInstances(at)).result.find(
          (i) => i.id === second.instance_id,
        ),
      (i) => !!i?.started_on,
    );
    const created = Date.parse(row!.created_on);
    const started = Date.parse(row!.started_on!);
    expect(started - created).toBeGreaterThan(2000);
    const bound = new Date((created + started) / 2).toISOString();
    const before = await workflows.listInstances({ ...at, date_end: bound });
    const after = await workflows.listInstances({ ...at, date_start: bound });
    expect(before.result.map((i) => i.id)).toContain(second.instance_id);
    expect(after.result.map((i) => i.id)).not.toContain(second.instance_id);
    expect(await workflows.getInstance(blocked)).toMatchObject({
      status: "paused",
      steps: pending.steps,
    });
    await workflows.changeInstanceStatus({ ...blocked, status: "resume" });
    await until(
      () => workflows.getInstance(blocked),
      (d) => d.status === "running" || d.status === "waiting",
    );
    await workflows.sendEvent({
      ...blocked,
      event_type: "unlock",
      body: { ok: true },
    });
    expect((await status(blocked, "complete")).output).toEqual({ ok: true });
  },
);
