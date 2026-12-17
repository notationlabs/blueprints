import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program, timestamp, until, uuid } from "../fixtures.ts";
import { instance, ready, status, waiting } from "./helpers.ts";

test(
  "a restart during an event wait replaces the active run and reuses the instance ID",
  billable,
  async () => {
    const code = program(`
    const marker=await step.do("marker",async()=>crypto.randomUUID());
    await step.waitForEvent("gate",{type:"proceed",timeout:"5 minutes"});
    return marker;
  `);
    const { at } = await ready({}, code);
    const target = instance(at, "restartable");
    await workflows.createInstance({ ...target, params: { key: "same" } });
    const before = await waiting(target);
    expect(before.steps[0].output).toEqual(uuid);
    const ack = await workflows.changeInstanceStatus({
      ...target,
      status: "restart",
    });
    expect(ack).toEqual({ status: "queued", timestamp });
    const next = await until(
      () => workflows.getInstance(target),
      (d) =>
        d.steps[1]?.finished === false &&
        d.steps[0].output !== before.steps[0].output,
    );
    expect(next.params).toEqual(before.params);
    expect(next.queued).not.toBe(before.queued);
    await workflows.sendEvent({ ...target, event_type: "proceed", body: {} });
    expect((await status(target, "complete")).output).toEqual(
      next.steps[0].output,
    );
  },
);
