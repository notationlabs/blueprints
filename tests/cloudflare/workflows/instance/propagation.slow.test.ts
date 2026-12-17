import { expect, onTestFinished, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import { billable, missing, settle, workflows } from "../helpers.ts";
import { current, until } from "../fixtures.ts";
import {
  duplicate,
  gone,
  instance,
  ready,
  status,
  waiting,
} from "./helpers.ts";

// These tests need to catch Cloudflare between the write and its propagation.
test(
  "workflow deletion and name reuse do not immediately release an existing instance ID",
  billable,
  async () => {
    const { at, result, input } = await ready();
    const old = instance(at, "prior");
    onTestFinished(async () => {
      const receipt = await settle(workflows.deleteInstance(old));
      if (!receipt.ok && !(receipt.error instanceof CloudflareNotFoundError))
        throw receipt.error;
      await until(
        () => settle(workflows.getInstance(old)),
        (r) => !r.ok && r.error instanceof CloudflareNotFoundError,
        90000,
        2500,
      );
    });
    await workflows.createInstance({ ...old, params: { keep: true } });
    const before = await status(old, "complete");
    expect(before.versionId).toBe(result.version_id);
    await workflows.deleteWorkflow(at);
    await missing(workflows.getWorkflow(at));
    expect((await workflows.listVersions(at)).result).toMatchObject([
      { workflow_id: result.id, id: result.version_id },
    ]);
    expect(await workflows.getInstance(old)).toEqual(before);
    const next = await workflows.putWorkflow(input);
    expect(next.id).not.toBe(result.id);
    expect(await workflows.getInstance(old)).toEqual(before);
    await duplicate(workflows.createInstance(old));
    await until(
      () => workflows.listInstances(at),
      (page) => page.result.length === 0,
      120000,
      5000,
    );
    await missing(current(at, result.version_id), "10300", "version");
    expect((await current(at, next.version_id)).workflow_id).toBe(next.id);
  },
);

test(
  "an immediate launch can still use the old workflow version and a deleted ID can remain reserved",
  billable,
  async () => {
    const { at, input, result } = await ready();
    const old = instance(at, "prior");
    await workflows.createInstance({ ...old, params: { wait: true } });
    await waiting(old);
    const changed = await workflows.putWorkflow({
      ...input,
      limits: { steps: 2 },
    });
    expect(changed.version_id).not.toBe(result.version_id);
    expect((await current(at, changed.version_id)).limits.steps).toBe(2);
    const next = instance(at, "immediate");
    expect((await workflows.createInstance(next)).version_id).toBe(
      result.version_id,
    );
    expect((await status(next, "complete")).versionId).toBe(result.version_id);
    await workflows.deleteInstance(old);
    await duplicate(workflows.createInstance(old));
    await gone(old);
  },
);
