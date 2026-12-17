import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program } from "../fixtures.ts";
import { instance, ready, status } from "./helpers.ts";

test(
  "explicit null and absent inputs have distinct representations in an instance and its step",
  billable,
  async () => {
    const { at } = await ready(
      {},
      program(`
    const value = await step.do("read", async () => event.payload);
    return { defined: event.payload !== undefined, value };
  `),
    );
    await workflows.createInstance({
      ...at,
      instance_id: "null",
      params: null,
    });
    await workflows.createInstances({
      ...at,
      body: [
        { instance_id: "batch-null", params: null },
        { instance_id: "absent" },
      ],
    });
    for (const name of ["null", "batch-null", "absent"]) {
      const target = instance(at, name);
      const run = await status(target, "complete");
      const step = await workflows.getInstanceStep({
        ...target,
        name: "read-1",
        type: "step",
      });
      if (name === "absent") {
        expect(run).not.toHaveProperty("params");
        expect(run.output).toStrictEqual({ defined: false });
        expect(run.steps[0].output).toBeNull();
        expect(step).toStrictEqual({ status: "complete", error: null });
      } else {
        expect(run.params).toBeNull();
        expect(run.output).toStrictEqual({ defined: true, value: null });
        expect(run.steps[0].output).toBe("null");
        expect(step).toStrictEqual({
          status: "complete",
          error: null,
          output: null,
        });
      }
    }
  },
);
