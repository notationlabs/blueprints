import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { create, until } from "../fixtures.ts";
import { cleanInstances, instance, status } from "./helpers.ts";

test(
  "an immediate launch can fail to find the Worker while a later launch of the same version succeeds",
  billable,
  async () => {
    // Each deployment gives one chance to observe the delay before the Worker is available.
    for (let sample = 0; sample < 4; sample++) {
      const { at, worker, result } = await create();
      cleanInstances(at);
      const early = instance(at, "early");
      const receipt = await workflows.createInstance(early);
      expect(receipt).toEqual({
        id: early.instance_id,
        status: "queued",
        workflow_id: result.id,
        version_id: result.version_id,
      });
      const first = await until(
        () => workflows.getInstance(early),
        (d) => d.end !== null,
      );
      if (first.status === "complete") {
        expect(first.output).toEqual({ id: early.instance_id, label: "first" });
        continue;
      }
      expect(first).toMatchObject({
        status: "errored",
        versionId: receipt.version_id,
        success: false,
        error: { name: "Error", message: "Worker not found." },
        step_count: 0,
        steps: [],
      });
      await worker.ready();
      const late = instance(at, "late");
      expect((await workflows.createInstance(late)).version_id).toBe(
        receipt.version_id,
      );
      expect(await status(late, "complete")).toMatchObject({
        versionId: receipt.version_id,
        output: { id: late.instance_id, label: "first" },
      });
      expect(await workflows.getInstance(early)).toEqual(first);
      return;
    }
    throw new Error("All four Workers were available on the first launch.");
  },
);
