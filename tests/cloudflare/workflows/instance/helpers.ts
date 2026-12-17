import { expect, onTestFinished } from "vitest";
import type {
  GetInstanceInput,
  GetInstanceOutput,
  GetWorkflowInput,
} from "../../../../blueprints/cloudflare/workflows.ts";
import {
  CloudflareAlreadyExistsError,
  CloudflareNotFoundError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { create, until } from "../fixtures.ts";
import { expectError, failure, settle, workflows } from "../helpers.ts";

export const instance = (workflow: GetWorkflowInput, instance_id: string) => ({
  ...workflow,
  instance_id,
});
export const status = (
  input: GetInstanceInput,
  state: GetInstanceOutput["status"],
) =>
  until(
    () => workflows.getInstance(input),
    (detail) => detail.status === state,
  );

export async function gone(
  at: GetInstanceInput,
  timeout = 90000,
  interval = 2500,
) {
  const last = await until(
    () => settle(workflows.getInstance({ ...at, simple: "true" })),
    (read) => !read.ok,
    timeout,
    interval,
  );
  if (last.ok) throw new Error("Instance is still readable.");
  expectError(last.error, CloudflareNotFoundError, {
    code: "10400",
    status: 404,
    message: "workflows.api.error.instance.not_found",
  });
}

export function cleanInstances(at: GetWorkflowInput, tracked: string[] = []) {
  onTestFinished(async () => {
    const list = async () => {
      const page = await settle(
        workflows.listInstances({ ...at, per_page: 100 }),
      );
      if (page.ok) return page.body.result;
      if (
        page.error instanceof CloudflareNotFoundError &&
        page.error.code === "10200"
      )
        return [];
      throw page.error;
    };
    const ids = new Set(tracked);
    const errors = [];
    try {
      for (const { id } of await list()) ids.add(id);
    } catch (error) {
      errors.push(error);
    }
    for (const id of ids) {
      try {
        await workflows.deleteInstance(instance(at, id));
      } catch (error) {
        if (!(error instanceof CloudflareNotFoundError)) errors.push(error);
      }
    }
    if (errors.length)
      throw new AggregateError(errors, "Instance cleanup failed");
    if (ids.size)
      await until(list, (remaining) => remaining.length === 0, 90000, 2500);
  });
}

export async function ready(...args: Parameters<typeof create>) {
  const fixture = await create(...args);
  cleanInstances(fixture.at);
  await fixture.worker.ready();
  return fixture;
}

export async function duplicate(request: Promise<unknown>) {
  expectError(await failure(request), CloudflareAlreadyExistsError, {
    code: "10405",
    status: 400,
    message: "workflows.api.error.instance.already_exists",
  });
}

export const waiting = (at: GetInstanceInput) =>
  until(
    () => workflows.getInstance(at),
    (detail) =>
      detail.steps.some(
        (s) => s.type === "waitForEvent" && s.finished === false,
      ),
  );

export async function lateEvent(request: Promise<unknown>) {
  expectError(await failure(request), CloudflarePreconditionError, {
    status: 400,
    code: "10407",
    message: "workflows.api.error.instance.in_finite_state",
  });
}

// A launch can still select the old version after PUT has returned a new one.
export function launchPublished(at: GetWorkflowInput, version_id: string) {
  return until(
    () => workflows.createInstance(at),
    (receipt) => receipt.version_id === version_id,
    150000,
    25000,
  );
}
