import { expect, test } from "vitest";
import { billable, missing, workflows } from "../helpers.ts";
import { host, reserve, until, workers } from "../fixtures.ts";
import {
  cleanInstances,
  instance,
  launchPublished,
  ready,
  status,
} from "./helpers.ts";

test(
  "the API can queue an instance for a stored class that the Worker does not export",
  billable,
  async () => {
    const { at, worker, result } = await ready({ class_name: "NoSuchExport" });
    // Rule out a Worker that is still propagating before testing the missing class.
    const control = await reserve();
    await workflows.putWorkflow({
      ...control,
      script_name: worker.script_name,
      class_name: "Echo",
    });
    cleanInstances(control);
    const exported = instance(control, "exported");
    await workflows.createInstance(exported);
    expect((await status(exported, "complete")).output).toEqual({
      id: exported.instance_id,
      label: "first",
    });
    const id = instance(at, "no-export");
    expect(await workflows.createInstance(id)).toMatchObject({
      workflow_id: result.id,
      version_id: result.version_id,
      status: "queued",
    });
    const failed = await status(id, "errored");
    expect(failed).toMatchObject({
      success: false,
      step_count: 0,
      error: { message: expect.any(String) },
    });
    expect((await workflows.getWorkflow(at)).script_name).toBe(
      worker.script_name,
    );
  },
);

test(
  "a deleted Worker can be replaced without recreating the workflow",
  billable,
  async () => {
    const replacement = await host();
    const { at, worker, input, result } = await ready();
    await workers.deleteWorker(worker.at);
    await until(
      () => workflows.getWorkflow(at),
      (w) => w.script_deleted === true,
    );
    const missingHost = instance(at, "orphan");
    await missing(workflows.createInstance(missingHost));
    await missing(
      workflows.createInstances({
        ...at,
        body: [{ instance_id: "batch-orphan" }],
      }),
    );
    expect(await workflows.getWorkflow(at)).toMatchObject({
      id: result.id,
      script_deleted: true,
    });
    const next = await workflows.putWorkflow({
      ...input,
      script_name: replacement.script_name,
    });
    expect(next.id).toBe(result.id);
    expect(next.version_id).not.toBe(result.version_id);
    await until(
      () => workflows.getWorkflow(at),
      (w) => w.script_name === replacement.script_name && !w.script_deleted,
    );
    await replacement.ready();
    const receipt = await launchPublished(at, next.version_id);
    const recovered = instance(at, receipt.id);
    expect((await status(recovered, "complete")).versionId).toBe(
      next.version_id,
    );
  },
);
