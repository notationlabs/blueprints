import { expect, test } from "vitest";
import { account, billable, uniqueName, workflows } from "../helpers.ts";
import { until, workers } from "../fixtures.ts";
import { instance, ready, status } from "./helpers.ts";

test(
  "a Worker rename reaches workflow reads without a new PUT and keeps the execution version",
  billable,
  async () => {
    const { worker, at, result } = await ready();
    const name = uniqueName();
    const renamed = await workers.editWorker({ ...worker.at, name });
    expect(renamed).toMatchObject({ id: worker.at.worker_id, name });
    expect((await workers.getWorker({ ...account, worker_id: name })).id).toBe(
      worker.at.worker_id,
    );
    const launch = instance(at, "renamed");
    expect(await workflows.createInstance(launch)).toMatchObject({
      status: "queued",
      version_id: result.version_id,
      workflow_id: result.id,
    });
    expect(await status(launch, "complete")).toMatchObject({
      versionId: result.version_id,
      output: { label: "first", id: launch.instance_id },
    });
    const matches = { id: result.id, script_name: name };
    const detail = await until(
      () => workflows.getWorkflow(at),
      (w) => w.script_name === name,
    );
    expect(detail).toMatchObject(matches);
    expect(detail).not.toHaveProperty("script_deleted");
    const list = await until(
      () => workflows.listWorkflows({ ...account, search: at.workflow_name }),
      (p) => p.result[0]?.script_name === name,
    );
    expect(list.result).toMatchObject([matches]);
    expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
      result.version_id,
    ]);
  },
);
