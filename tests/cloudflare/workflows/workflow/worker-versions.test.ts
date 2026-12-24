import { expect, onTestFinished, test } from "vitest";
import {
  CloudflareError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { PutWorkflowInput } from "../../../../blueprints/cloudflare/workflows.ts";
import { modules } from "../../workers/helpers.ts";
import {
  account,
  expectError,
  failure,
  missing,
  settle,
  uniqueName,
  workflows,
} from "../helpers.ts";
import {
  create,
  program,
  reserve,
  source,
  until,
  workers,
} from "../fixtures.ts";

type WorkerKey = { account_id: string; worker_id: string };

const upload = (
  worker: WorkerKey,
  options: Partial<Parameters<typeof workers.createVersion>[0]> = {},
) =>
  workers.createVersion({
    ...worker,
    deploy: true,
    compatibility_date: "2026-10-01",
    ...modules(source()),
    ...options,
  });

async function workerWithoutVersion() {
  const name = uniqueName();
  const worker = { ...account, worker_id: name };
  const absent = async () => {
    const read = await settle(workers.getWorker(worker));
    return !read.ok && read.error instanceof CloudflareNotFoundError;
  };
  onTestFinished(async () => {
    const result = await settle(workers.deleteWorker(worker));
    if (!result.ok && !(result.error instanceof CloudflareNotFoundError))
      throw result.error;
    await until(absent, (gone) => gone);
  });
  worker.worker_id = (await workers.createWorker({ ...account, name })).id;
  return { name, worker, absent };
}

async function internalError(input: PutWorkflowInput) {
  expectError(await failure(workflows.putWorkflow(input)), CloudflareError, {
    status: 500,
    code: "10001",
    message: "workflows.api.error.internal_server",
  });
}

test("a PUT for a Worker without a deployed version produces an internal error", async () => {
  const { name, worker } = await workerWithoutVersion();
  const at = await reserve();
  const input = { ...at, script_name: name, class_name: "Echo" };
  await internalError(input);
  await upload(worker, { deploy: false });
  await internalError(input);
  await missing(workflows.getWorkflow(at));
  await upload(worker);
  const created = await workflows.putWorkflow(input);
  expect((await workflows.getWorkflow(at)).id).toBe(created.id);
});

test("a PUT for a deleted Worker produces an internal error and leaves the workflow and its versions unchanged", async () => {
  const { name, worker, absent } = await workerWithoutVersion();
  await upload(worker);
  const at = await reserve();
  const input = { ...at, script_name: name, class_name: "Echo" };
  const { id, version_id } = await workflows.putWorkflow(input);
  await workers.deleteWorker(worker);
  await until(absent, (gone) => gone);
  await internalError(input);
  await internalError({ ...input, class_name: "Other" });
  const other = await reserve();
  await internalError({ ...input, ...other });
  await missing(workflows.getWorkflow(other));
  expect(await workflows.getWorkflow(at)).toMatchObject({
    id,
    script_name: name,
    class_name: "Echo",
  });
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    version_id,
  ]);
});

test("an identical PUT creates a workflow version after every new Worker version, whether or not it changes or is deployed", async () => {
  const { at, input, result, worker } = await create();
  const versions = [result.version_id];
  const bindings = [{ type: "plain_text" as const, name: "LABEL", text: "a" }];
  for (const options of [
    { bindings },
    // The same Worker again.
    { bindings },
    { bindings, deploy: false },
  ]) {
    await upload(worker.at, options);
    const { version_id } = await workflows.putWorkflow(input);
    expect(versions).not.toContain(version_id);
    versions.unshift(version_id);
    expect((await workflows.putWorkflow(input)).version_id).toBe(version_id);
  }
  // This setting belongs to the Worker and not to a version.
  await workers.editWorker({ ...worker.at, logpush: true });
  expect((await workers.getWorker(worker.at)).logpush).toBe(true);
  expect((await workflows.putWorkflow(input)).version_id).toBe(versions[0]);
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual(
    versions,
  );
});

test("a PUT restores the workflow of a deleted Worker once a new Worker has the name", async () => {
  const { name, worker, absent } = await workerWithoutVersion();
  await upload(worker);
  const at = await reserve();
  const input = { ...at, script_name: name, class_name: "Echo" };
  const { id } = await workflows.putWorkflow(input);
  await workers.deleteWorker(worker);
  await until(absent, (gone) => gone);
  // Cloudflare sets the flag a moment after it deletes the Worker.
  await until(
    () => workflows.getWorkflow(at),
    (w) => w.script_deleted === true,
  );
  const replacement = await workers.createWorker({ ...account, name });
  worker.worker_id = replacement.id;
  await upload(worker);
  expect((await workflows.getWorkflow(at)).script_deleted).toBe(true);
  expect((await workflows.putWorkflow(input)).id).toBe(id);
  expect(await workflows.getWorkflow(at)).not.toHaveProperty("script_deleted");
});

test("a workflow version shows the code of the newest Worker version, and deploying that version or an older one creates no workflow version", async () => {
  const code = (step: string) =>
    program(`await step.do("${step}", async () => 1);`);
  const { at, input, result, worker } = await create({}, code("older"));
  const steps = async (version_id: string) => {
    const { graph } = await until(
      () => workflows.getVersionGraph({ ...at, version_id }),
      (v) => v.graph !== null,
    );
    return graph!.workflow.nodes;
  };
  expect(await steps(result.version_id)).toMatchObject([{ name: "older" }]);
  const newest = await upload(worker.at, {
    ...modules(code("newer")),
    deploy: false,
  });
  const { version_id } = await workflows.putWorkflow(input);
  expect(version_id).not.toBe(result.version_id);
  expect(await steps(version_id)).toMatchObject([{ name: "newer" }]);
  const script = { ...account, script_name: worker.script_name };
  for (const deployed of [newest.id, worker.version.id]) {
    await workers.createDeployment({
      ...script,
      strategy: "percentage",
      versions: [{ version_id: deployed, percentage: 100 }],
    });
    await until(
      () => workers.listDeployments(script),
      ({ result }) =>
        result.deployments[0]?.versions[0]?.version_id === deployed,
    );
    expect((await workflows.putWorkflow(input)).version_id).toBe(version_id);
  }
  // The older Worker version is deployed again here.
  const changed = await workflows.putWorkflow({
    ...input,
    limits: { steps: 7 },
  });
  expect(changed.version_id).not.toBe(version_id);
  expect(await steps(changed.version_id)).toMatchObject([{ name: "newer" }]);
});
