import { expect, test } from "vitest";
import {
  call,
  CloudflareError,
} from "../../../../blueprints/cloudflare/transport.ts";
import type { GetWorkflowInput } from "../../../../blueprints/cloudflare/workflows.ts";
import {
  billable,
  expectError,
  failure,
  invalid,
  missing,
  uniqueName,
  workflows,
} from "../helpers.ts";
import { create, reserve, until } from "../fixtures.ts";
import { cleanInstances, instance, status } from "./helpers.ts";

async function missingInstance(at: GetWorkflowInput, parent = false) {
  const id = instance(at, uniqueName());
  const absent = (request: Promise<unknown>) =>
    parent ? missing(request) : missing(request, "10400", "instance");
  await absent(workflows.getInstance(id));
  await absent(
    workflows.getInstanceStep({ ...id, type: "step", name: "echo-1" }),
  );
  await absent(workflows.createSubscriptionToken(id));
  await absent(workflows.changeInstanceStatus({ ...id, status: "pause" }));
  await absent(
    workflows.sendEvent({ ...id, event_type: "unlock", body: { test: true } }),
  );
  await absent(workflows.deleteInstance(id));
}

test(
  "instance operations distinguish a missing workflow from a missing instance",
  billable,
  async () => {
    const absent = await reserve();
    await missing(workflows.listInstances(absent));
    await missing(workflows.createInstance({ ...absent, instance_id: "one" }));
    await missing(
      workflows.createInstances({ ...absent, body: [{ instance_id: "two" }] }),
    );
    await missing(workflows.deleteInstances({ ...absent, instances: ["one"] }));
    await missing(workflows.terminateInstances({ ...absent, body: ["one"] }));
    await missingInstance(absent, true);
    const { at } = await create();
    await missingInstance(at);
    expect((await workflows.listInstances(at)).result).toEqual([]);
  },
);

test("the termination job endpoint returns an internal error with and without a workflow", async () => {
  const absent = await reserve();
  const { at } = await create();
  for (const input of [absent, at]) {
    expectError(
      await failure(workflows.getTerminationStatus(input)),
      CloudflareError,
      {
        code: "10001",
        status: 500,
        message: "workflows.api.error.internal_server",
      },
    );
  }
  const path =
    "PUT /accounts/{account_id}/workflows/{workflow_name}/instances/terminate";
  for (const query of [{}, { status: "paused" }]) {
    expectError(
      await failure(call(path, { path: at, query })),
      CloudflareError,
      { code: "10002", status: 400, message: "workflows.api.error.body" },
    );
  }
  expectError(
    await failure(call(path, { path: at, body: {} })),
    CloudflareError,
    { code: "10000", status: 404, message: "workflows.api.error.not_found" },
  );
});

test(
  "both launch methods validate identifiers, placement and retention before creating instances",
  billable,
  async () => {
    const { at, worker } = await create();
    const controls: string[] = [];
    cleanInstances(at, controls);
    const valid = () => {
      const instance_id = "control-" + controls.length;
      controls.push(instance_id);
      return { instance_id };
    };
    for (const instance_id of [
      "-bad",
      "invalid.id",
      "a".repeat(101),
      "cf_" + "a".repeat(64),
    ]) {
      const invalidId = (request: Promise<unknown>) =>
        invalid(request, "10404", "workflows.api.error.instance.invalid_id");
      await invalidId(workflows.createInstance({ ...at, instance_id }));
      await invalidId(
        workflows.createInstances({
          ...at,
          body: [valid(), { instance_id }],
        }),
      );
    }
    for (const fields of [
      { location_hint: "invalid" },
      { instance_retention: { error_retention: "invalid" } },
      { instance_retention: { success_retention: "wrong" } },
    ]) {
      await invalid(workflows.createInstance({ ...at, ...fields } as never));
      await invalid(
        workflows.createInstances({
          ...at,
          body: [valid(), fields],
        } as never),
      );
    }
    await worker.ready();
    const accepted = instance(at, "accepted");
    controls.push(accepted.instance_id);
    await workflows.createInstance(accepted);
    await status(accepted, "complete");
    const page = await until(
      () => workflows.listInstances(at),
      (p) => p.result.some((i) => i.id === accepted.instance_id),
    );
    expect(page.result.map((i) => i.id)).toEqual([accepted.instance_id]);
    for (const id of controls.slice(0, -1)) {
      await missing(
        workflows.getInstance(instance(at, id)),
        "10400",
        "instance",
      );
    }
  },
);

test(
  "batch calls reject empty and oversized lists and require the correct body shape",
  billable,
  async () => {
    const { at } = await create();
    cleanInstances(at);
    // Repeat one ID so even an unexpected success creates at most one distinct instance.
    for (const ids of [[], Array<string>(101).fill("one")]) {
      await invalid(
        workflows.createInstances({
          ...at,
          body: ids.map((instance_id) => ({ instance_id })),
        }),
      );
      await invalid(workflows.deleteInstances({ ...at, instances: ids }));
      await invalid(workflows.terminateInstances({ ...at, body: ids }));
    }
    await invalid(
      workflows.createInstances({ ...at, body: { instances: [{}] } } as never),
    );
    await invalid(workflows.deleteInstances(at as never));
    await invalid(
      workflows.terminateInstances({
        ...at,
        body: { instances: ["one"] },
      } as never),
    );
    expect((await workflows.listInstances(at)).result).toEqual([]);
  },
);
