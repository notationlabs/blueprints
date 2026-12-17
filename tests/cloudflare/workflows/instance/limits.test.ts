import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program, timestamp, until } from "../fixtures.ts";
import { instance, launchPublished, ready, status } from "./helpers.ts";

test(
  "a workflow cap of one queues a second execution until the first active step finishes",
  billable,
  async () => {
    const code = program(`return step.do("hold",async()=>{
    if(event.payload.slow) await scheduler.wait(9000);
    return event.instanceId;
  });`);
    const { at } = await ready({ concurrency: { limit: 1 } }, code);
    const first = instance(at, "hold"),
      second = instance(at, "next");
    await workflows.createInstance({ ...first, params: { slow: true } });
    const active = await until(
      () => workflows.getInstance(first),
      (d) => !!d.steps[0]?.attempts?.length,
      18000,
      400,
    );
    expect(active).toMatchObject({
      status: "running",
      start: timestamp,
      end: null,
      steps: [
        {
          name: "hold-1",
          end: null,
          success: null,
          attempts: [
            { start: timestamp, end: null, error: null, success: null },
          ],
        },
      ],
    });
    await workflows.createInstance({ ...second, params: { slow: false } });
    const queued = await workflows.getInstance(second);
    expect(queued).toMatchObject({
      status: "queued",
      start: null,
      end: null,
      step_count: 0,
      steps: [],
    });
    const pending = await workflows.listInstances({ ...at, status: "queued" });
    expect(pending.result).toMatchObject([
      { id: "next", started_on: null, ended_on: null },
    ]);
    const done = await status(first, "complete");
    const next = await status(second, "complete");
    expect(Date.parse(next.start!)).toBeGreaterThanOrEqual(
      Date.parse(done.end!),
    );
    expect(next.output).toBe("next");
  },
);

test(
  "the execution version sets the step limit and a sleep does not count toward it",
  billable,
  async () => {
    const code = program(`
      if (event.payload?.sleep) await step.sleep("nap","1 second");
      const first=await step.do("first",async()=>1);
      if (event.payload?.sleep) return first;
      return step.do("second",async()=>2);`);
    const { at, input, result } = await ready({ limits: { steps: 1 } }, code);
    const restricted = instance(at, "restricted");
    await workflows.createInstance(restricted);
    const failed = await status(restricted, "errored");
    expect(failed.versionId).toBe(result.version_id);
    expect(failed.step_count).toBe(1);
    expect(failed.error).toMatchObject({
      name: "WorkflowFatalError",
      message: expect.stringMatching(/limit of 1 steps/),
    });
    const sleeper = instance(at, "sleep");
    await workflows.createInstance({ ...sleeper, params: { sleep: true } });
    expect(await status(sleeper, "complete")).toMatchObject({
      versionId: result.version_id,
      output: 1,
      step_count: 2,
      steps: [
        { type: "sleep", finished: true },
        { type: "step", success: true },
      ],
    });
    const changed = await workflows.putWorkflow({
      ...input,
      limits: { steps: 2 },
    });
    expect(changed).not.toHaveProperty("triggered_on");
    expect(changed.version_id).not.toBe(result.version_id);
    const receipt = await launchPublished(at, changed.version_id);
    const open = instance(at, receipt.id);
    expect(await status(open, "complete")).toMatchObject({
      versionId: changed.version_id,
      step_count: 2,
      output: 2,
    });
  },
);
