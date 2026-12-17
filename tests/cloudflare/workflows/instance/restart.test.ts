import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program, timestamp, until, uuid } from "../fixtures.ts";
import {
  instance,
  launchPublished,
  ready,
  status,
  waiting,
} from "./helpers.ts";

test(
  "a restart selector reuses earlier results and a full restart repeats every step",
  billable,
  async () => {
    const code = program(`
    const values=[];
    for(let i=0;i<3;i++) values.push(await step.do("item",async()=>crypto.randomUUID()));
    return values;`);
    const { at, result } = await ready({}, code);
    const id = instance(at, "restart");
    const params = { keep: true };
    await workflows.createInstance({ ...id, params });
    const first = await status(id, "complete");
    const outputs = (run: typeof first) => {
      expect(run).toMatchObject({
        params,
        versionId: result.version_id,
        step_count: 3,
        status: "complete",
        output: [uuid, uuid, uuid],
      });
      expect(run.steps.map((s) => s.name)).toEqual([
        "item-1",
        "item-2",
        "item-3",
      ]);
      return run.steps.map((s) => s.output);
    };
    const original = outputs(first);
    const restart = async (
      previous: typeof first,
      from?: { name: string; type: "do"; count: number },
    ) => {
      const ack = await workflows.changeInstanceStatus({
        ...id,
        status: "restart",
        from,
      });
      expect(ack).toEqual({ status: "queued", timestamp });
      return until(
        () => workflows.getInstance(id),
        (d) => d.status === "complete" && d.end !== previous.end,
      );
    };
    const second = await restart(first, { name: "item", type: "do", count: 2 });
    const partial = outputs(second);
    expect(partial[0]).toEqual(original[0]);
    expect(partial[1]).not.toEqual(original[1]);
    expect(partial[2]).not.toEqual(original[2]);
    const third = await restart(second);
    const full = outputs(third);
    for (const [index, value] of full.entries())
      expect(value).not.toEqual(partial[index]);
  },
);

test(
  "a running instance keeps its version until a full restart picks up the new deployment",
  billable,
  async () => {
    const code = (label: string) =>
      program(`
    const before=await step.do("start",async()=>"${label}");
    if(event.payload?.wait)await step.waitForEvent("gate",{type:"unlock",timeout:"5 minutes"});
    return {before,after:"${label}"};`);
    const { at, result, worker, input } = await ready({}, code("first"));
    const original = instance(at, "older");
    const launch = await workflows.createInstance({
      ...original,
      params: { wait: true },
    });
    expect(launch.version_id).toBe(result.version_id);
    await waiting(original);
    await worker.deploy(code("second"));
    const changed = await workflows.putWorkflow(input);
    expect(changed.version_id).not.toBe(result.version_id);
    await worker.ready();
    const fresh = await launchPublished(at, changed.version_id);
    const next = instance(at, fresh.id);
    expect(fresh.version_id).toBe(changed.version_id);
    expect(await status(next, "complete")).toMatchObject({
      versionId: fresh.version_id,
      output: { before: "second", after: "second" },
    });
    await workflows.sendEvent({
      ...original,
      event_type: "unlock",
      body: { finish: true },
    });
    const before = await status(original, "complete");
    expect(before).toMatchObject({
      versionId: launch.version_id,
      output: { before: "first", after: "first" },
    });
    await workflows.changeInstanceStatus({ ...original, status: "restart" });
    const restarted = await waiting(original);
    expect(restarted.versionId).toBe(changed.version_id);
    await workflows.sendEvent({
      ...original,
      event_type: "unlock",
      body: { finish: true },
    });
    expect(await status(original, "complete")).toMatchObject({
      versionId: changed.version_id,
      output: { before: "second", after: "second" },
    });
  },
);

test(
  "restart acknowledges an unmatched step without rerunning the completed execution",
  billable,
  async () => {
    const { at } = await ready(
      {},
      program('return step.do("only",async()=>crypto.randomUUID());'),
    );
    const id = instance(at, "selector");
    await workflows.createInstance(id);
    const before = await status(id, "complete");
    const ack = await workflows.changeInstanceStatus({
      ...id,
      status: "restart",
      from: { name: "absent" },
    });
    expect(ack).toEqual({ status: "queued", timestamp });
    for (let i = 0; i < 3; i++) {
      await delay(2500);
      expect(await workflows.getInstance(id)).toEqual(before);
    }
    await workflows.changeInstanceStatus({
      ...id,
      status: "restart",
      from: { name: "only" },
    });
    const after = await until(
      () => workflows.getInstance(id),
      (d) => d.end !== before.end && d.end !== null,
    );
    expect(after.status).toEqual("complete");
    expect(after.output).not.toEqual(before.output);
  },
);
