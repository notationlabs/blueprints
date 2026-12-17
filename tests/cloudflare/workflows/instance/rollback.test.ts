import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program, timestamp } from "../fixtures.ts";
import { instance, lateEvent, ready, status, waiting } from "./helpers.ts";

const code = program(`
  await step.do("reserve",async()=>"item",{
    rollback:async({output})=>{
      if(event.payload.broken) throw new Error("rollback failed");
      return output;
    },
    rollbackConfig:{retries:{limit:0,delay:"1 second"}}
  });
  if(event.payload.wait) return step.waitForEvent("gate",{type:"unlock",timeout:"5 minutes"});
  throw new Error("cancelled");`);

test(
  "termination runs registered rollback handlers only when requested",
  billable,
  async () => {
    const { at } = await ready({}, code);
    for (const rollback of [true, false]) {
      const input = instance(at, rollback ? "with" : "without");
      await workflows.createInstance({ ...input, params: { wait: true } });
      await waiting(input);
      await workflows.changeInstanceStatus({
        ...input,
        status: "terminate",
        rollback,
      });
      const final = await status(input, "terminated");
      const records = final.steps.filter((s) => s.type === "rollback");
      if (rollback) {
        expect(final.rollback).toEqual({ outcome: "complete", error: null });
        expect(records).toMatchObject([
          {
            type: "rollback",
            start: timestamp,
            end: timestamp,
            success: true,
            attempts: [{ error: null, success: true }],
          },
        ]);
      } else {
        expect(final.rollback).toBeNull();
        expect(records).toEqual([]);
      }
    }
  },
);

test(
  "rollback outcome distinguishes a failed compensation from the original exception",
  billable,
  async () => {
    const { at } = await ready({}, code);
    const input = instance(at, "failed");
    await workflows.createInstance({ ...input, params: { broken: true } });
    const final = await status(input, "errored");
    await lateEvent(
      workflows.sendEvent({
        ...input,
        event_type: "unlock",
        body: { late: true },
      }),
    );
    const error = { name: "Error", message: "rollback failed" };
    expect(final.error).toEqual({ name: "Error", message: "cancelled" });
    expect(final.rollback).toEqual({ outcome: "failed", error });
    expect(final.steps.filter((s) => s.type === "rollback")).toMatchObject([
      { success: false, attempts: [{ success: false, error }] },
    ]);
  },
);
