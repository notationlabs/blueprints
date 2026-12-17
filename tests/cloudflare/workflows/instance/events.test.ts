import { expect, test } from "vitest";
import { billable, invalid, workflows } from "../helpers.ts";
import { program, timestamp } from "../fixtures.ts";
import { lateEvent, instance, ready, status, waiting } from "./helpers.ts";

test(
  "event delivery updates the waiting step and the result, and a completed instance refuses late events",
  billable,
  async () => {
    const { at } = await ready();
    const id = instance(at, "events");
    await workflows.createInstance({ ...id, params: { wait: true } });
    const pending = await waiting(id);
    expect(pending).toMatchObject({
      end: null,
      success: null,
      output: null,
      error: null,
      rollback: null,
      step_count: 2,
    });
    const gate = pending.steps[1];
    expect(gate).toEqual({
      type: "waitForEvent",
      name: "gate-1",
      event_type: "unlock",
      start: timestamp,
      error: null,
      finished: false,
    });
    const selector = { ...id, name: "gate-1", type: "waitForEvent" as const };
    expect(await workflows.getInstanceStep(selector)).toEqual({
      status: "waiting",
      output: null,
      event_type: "unlock",
      error: null,
    });
    await invalid(workflows.getInstanceStep({ ...selector, attempt: 1 }));
    const token = await workflows.createSubscriptionToken(id);
    expect(typeof token.token === "string" && token.token.length > 0).toBe(
      true,
    );
    expect(token.websocketUrl.startsWith("wss://")).toBe(true);
    const body = { a: 1, nested: [true, null, "data"] };
    const input = { ...id, event_type: "unlock", body };
    const receipt = await workflows.sendEvent(input);
    expect(receipt).toEqual({ instanceId: id.instance_id, timestamp });
    const done = await status(id, "complete");
    expect(done).toMatchObject({
      output: body,
      params: { wait: true },
      error: null,
      success: true,
      step_count: 2,
    });
    expect(done.steps[1]).toEqual({
      ...gate,
      end: timestamp,
      finished: true,
      output: JSON.stringify(body),
    });
    expect(await workflows.getInstanceStep(selector)).toEqual({
      status: "complete",
      output: body,
      event_type: "unlock",
      error: null,
    });
    await lateEvent(workflows.sendEvent(input));
    expect(await workflows.getInstance(id)).toEqual(done);
  },
);

test(
  "events for a later wait are buffered and consumed in arrival order",
  billable,
  async () => {
    const code = program(`
    const go=await step.waitForEvent("start",{type:"go",timeout:"5 minutes"});
    const one=await step.waitForEvent("read",{type:"value",timeout:"5 minutes"});
    const two=await step.waitForEvent("read",{type:"value",timeout:"5 minutes"});
    return [go.payload,one.payload,two.payload];`);
    const { at } = await ready({}, code);
    const id = instance(at, "buffer");
    await workflows.createInstance(id);
    await waiting(id);
    const send = (event_type: string, body: unknown) =>
      workflows.sendEvent({ ...id, event_type, body });
    await invalid(workflows.sendEvent({ ...id, event_type: "go" } as never));
    await invalid(send("not.valid", {}));
    await invalid(send("x".repeat(101), {}));
    await send("value", { n: 1 });
    await send("value", { n: 2 });
    expect((await workflows.getInstance(id)).steps).toMatchObject([
      { name: "start-1", finished: false },
    ]);
    await send("go", { ready: true });
    const done = await status(id, "complete");
    expect(done.output).toEqual([{ ready: true }, { n: 1 }, { n: 2 }]);
    expect(done.steps.map((s) => s.name)).toEqual([
      "start-1",
      "read-1",
      "read-2",
    ]);
  },
);

test(
  "event bodies preserve arrays, strings, numbers, booleans and null",
  billable,
  async () => {
    const code = program(`
      const signal = await step.waitForEvent("gate", {type:"unlock",timeout:"5 minutes"});
      return {payload:signal.payload};
    `);
    const { at } = await ready({}, code);
    const values = [[1, true, "text"], "example", 0, false, null];
    await workflows.createInstances({
      ...at,
      body: values.map((_, i) => ({ instance_id: "event-" + i })),
    });
    for (const [i, body] of values.entries()) {
      const id = instance(at, "event-" + i);
      await waiting(id);
      await workflows.sendEvent({ ...id, event_type: "unlock", body });
      expect((await status(id, "complete")).output).toEqual({ payload: body });
    }
  },
);
