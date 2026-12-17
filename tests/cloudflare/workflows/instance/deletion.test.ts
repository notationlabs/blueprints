import { expect, test } from "vitest";
import { billable, missing, workflows } from "../helpers.ts";
import { timestamp, until } from "../fixtures.ts";
import { gone, instance, ready, status, waiting } from "./helpers.ts";

test(
  "deleting a waiting instance frees its ID for a new execution",
  billable,
  async () => {
    const { at } = await ready();
    const input = instance(at, "reusable");
    const original = await workflows.createInstance({
      ...input,
      params: { wait: true },
    });
    const before = await waiting(input);
    expect(await workflows.deleteInstance(input)).toEqual({
      instanceId: original.id,
      timestamp,
    });
    await gone(input);
    await until(
      () => workflows.listInstances(at),
      (page) => page.result.length === 0,
    );
    await missing(workflows.deleteInstance(input), "10400", "instance");
    const receipt = await workflows.createInstance({
      ...input,
      params: { next: true },
    });
    expect(receipt).toEqual(original);
    const after = await status(input, "complete");
    expect(after.queued).not.toEqual(before.queued);
    expect(after.params).toEqual({ next: true });
    expect(after.steps.map((s) => s.name)).toEqual(["echo-1"]);
  },
);

test(
  "batch deletion reports repeated successes and per-ID errors and preserves omitted instances",
  billable,
  async () => {
    const { at } = await ready();
    const waitingId = instance(at, "waiting"),
      complete = instance(at, "complete"),
      control = instance(at, "control");
    await workflows.createInstances({
      ...at,
      body: [
        { instance_id: "waiting", params: { wait: true } },
        { instance_id: "complete" },
        { instance_id: "control" },
      ],
    });
    await waiting(waitingId);
    await status(complete, "complete");
    const before = await status(control, "complete");
    const instances = ["complete", "absent", "waiting", "complete"];
    const receipt = await workflows.deleteInstances({ ...at, instances });
    expect(receipt).toEqual({
      deleted: [{ id: "complete" }, { id: "waiting" }, { id: "complete" }],
      errors: [
        {
          id: "absent",
          code: 10400,
          message: "workflows.api.error.instance.not_found",
        },
      ],
    });
    await gone(complete);
    await gone(waitingId);
    const remaining = await until(
      () => workflows.listInstances(at),
      (page) => page.result.length === 1,
    );
    expect(remaining.result[0].id).toBe("control");
    expect(await workflows.getInstance(control)).toEqual(before);
    const again = await workflows.deleteInstances({ ...at, instances });
    expect(again).toEqual({
      deleted: [],
      errors: instances.map((id) => ({
        id,
        code: 10400,
        message: "workflows.api.error.instance.not_found",
      })),
    });
  },
);
