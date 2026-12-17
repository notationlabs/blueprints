import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { until } from "../fixtures.ts";
import { instance, ready, status, waiting } from "./helpers.ts";

test(
  "a queued run starts after pausing an instance that is still running with a pending event wait",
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
