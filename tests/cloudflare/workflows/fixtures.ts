import { setTimeout as delay } from "node:timers/promises";
import { expect, onTestFinished } from "vitest";
import { Workers } from "../../../blueprints/cloudflare/workers.ts";
import { CloudflareNotFoundError } from "../../../blueprints/cloudflare/transport.ts";
import type {
  GetWorkflowInput,
  PutWorkflowInput,
} from "../../../blueprints/cloudflare/workflows.ts";
import { modules } from "../workers/helpers.ts";
import {
  account,
  expectError,
  missing,
  settle,
  uniqueName,
  workflows,
} from "./helpers.ts";

export const workers = new Workers({ requestTimeout: 20_000 });
export const uuid = expect.stringMatching(
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
);
export const timestamp = expect.stringMatching(
  /^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d+)?Z$/,
);

export function program(body: string) {
  return `import { WorkflowEntrypoint } from "cloudflare:workers";
export class Echo extends WorkflowEntrypoint {
  async run(event, step) {
    ${body}
  }
}
export class Other extends WorkflowEntrypoint {
  async run(event, step) {
    return step.do("other", async () => "other");
  }
}
export default { fetch() { return new Response("fixture"); } };`;
}

export function source(label = "first") {
  return program(`const echo = await step.do("echo", async () => ({
      label: ${JSON.stringify(label)},
      id: event.instanceId,
      data: event.payload,
    }));
    if (event.payload?.wait) {
      const signal = await step.waitForEvent("gate", { type: "unlock", timeout: "5 minutes" });
      return signal.payload;
    }
    return echo;`);
}

export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
  timeout = 60000,
  interval = 1000,
) {
  const end = Date.now() + timeout;
  for (;;) {
    const value = await read();
    if (done(value)) return value;
    if (Date.now() >= end)
      throw new Error(
        "Timed out observing Workflows. Last read was " + JSON.stringify(value),
      );
    await delay(interval);
  }
}

export async function host(code = source()) {
  const script_name = uniqueName();
  const at = { ...account, worker_id: script_name };
  const absent = async () => {
    const read = await settle(workers.getWorker(at));
    if (read.ok) return false;
    expectError(read.error, CloudflareNotFoundError, {
      status: 404,
      code: "10007",
      message: "This Worker does not exist on your account.",
    });
    return true;
  };
  expect(await absent()).toBe(true);
  let owned = true;
  onTestFinished(async () => {
    if (!owned) return;
    const result = await settle(workers.deleteWorker(at));
    if (!result.ok && !(result.error instanceof CloudflareNotFoundError))
      throw result.error;
    // The Worker can remain readable briefly after DELETE succeeds.
    await until(absent, (gone) => gone);
  });
  const response = await settle(
    workers.createWorker({ ...account, name: script_name }),
  );
  if (!response.ok) {
    if (response.error.status! < 500) owned = false;
    throw response.error;
  }
  at.worker_id = response.body.id;
  let deployed = 0;
  async function deploy(next: string) {
    const response = await workers.createVersion({
      ...at,
      deploy: true,
      compatibility_date: "2026-10-01",
      ...modules(next),
    });
    deployed = Date.now();
    return response;
  }
  const version = await deploy(code);
  // Even 20 seconds after deployment a queued instance failed with "Worker not found."
  const ready = () => delay(Math.max(0, deployed + 45_000 - Date.now()));
  return { at, script_name, version, deploy, ready };
}

export async function reserve(workflow_name = uniqueName()) {
  const at = { ...account, workflow_name };
  await missing(workflows.getWorkflow(at));
  onTestFinished(async () => {
    const result = await settle(workflows.deleteWorkflow(at));
    if (!result.ok && !(result.error instanceof CloudflareNotFoundError))
      throw result.error;
    await missing(workflows.getWorkflow(at));
    // Search returns 10001 above 48 characters, even for a valid workflow name.
    const list = await workflows.listWorkflows({
      ...account,
      search: workflow_name.slice(0, 48),
    });
    expect(list.result.some((w) => w.name === workflow_name)).toBe(false);
  });
  return at;
}

export async function definition(code?: string) {
  const worker = await host(code);
  const at = await reserve();
  const input = { ...at, script_name: worker.script_name, class_name: "Echo" };
  return { worker, at, input };
}

export async function create(
  options: Partial<
    Omit<PutWorkflowInput, "account_id" | "workflow_name" | "script_name">
  > = {},
  code?: string,
) {
  const fixture = await definition(code);
  const input = { ...fixture.input, ...options };
  const result = await workflows.putWorkflow(input);
  return { ...fixture, input, result };
}

export function current(at: GetWorkflowInput, version_id: string) {
  return workflows.getVersion({ ...at, version_id });
}
