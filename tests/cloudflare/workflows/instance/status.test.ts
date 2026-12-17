import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  billable,
  expectError,
  failure,
  invalid,
  workflows,
} from "../helpers.ts";
import { timestamp, until } from "../fixtures.ts";
import { lateEvent, instance, ready, status, waiting } from "./helpers.ts";

test(
  "pause and resume acknowledge transitions while a waiting execution keeps its steps and can finish",
  billable,
  async () => {
    const { at } = await ready();
    const id = instance(at, "pausable");
    await workflows.createInstance({ ...id, params: { wait: true } });
    const pending = await waiting(id);
    const pause = await workflows.changeInstanceStatus({
      ...id,
      status: "pause",
    });
    expect(pause).toEqual({ status: "waitingForPause", timestamp });
    const paused = await status(id, "paused");
    expect(paused).toMatchObject({
      steps: pending.steps,
      versionId: pending.versionId,
      end: null,
      success: null,
    });
    const repeated = await workflows.changeInstanceStatus({
      ...id,
      status: "pause",
    });
    expect(repeated.status).toBe("waitingForPause");
    expect((await workflows.getInstance(id)).status).toBe("paused");
    const list = await until(
      () => workflows.listInstances({ ...at, status: "paused" }),
      (page) => page.result.length === 1,
    );
    expect(list.result[0]).toMatchObject({
      id: id.instance_id,
      status: "paused",
      ended_on: null,
    });
    const resumed = await workflows.changeInstanceStatus({
      ...id,
      status: "resume",
    });
    expect(resumed.timestamp).toEqual(timestamp);
    const active = await until(
      () => workflows.getInstance(id),
      (d) => ["running", "waiting"].includes(d.status),
    );
    expect(active.steps).toEqual(pending.steps);
    const body = { unlocked: true };
    await workflows.sendEvent({ ...id, event_type: "unlock", body });
    const done = await status(id, "complete");
    expect(done.output).toEqual(body);
    expect(done.steps[0]).toEqual(pending.steps[0]);
    for (const [action, code] of [
      ["resume", "10403"],
      ["terminate", "10401"],
    ] as const) {
      expectError(
        await failure(
          workflows.changeInstanceStatus({ ...id, status: action }),
        ),
        CloudflarePreconditionError,
        {
          code,
          status: 409,
          message: "workflows.api.error.instance.cannot_" + action,
        },
      );
    }
    expect(await workflows.getInstance(id)).toEqual(done);
    const latePause = await workflows.changeInstanceStatus({
      ...id,
      status: "pause",
    });
    expect(latePause.status).toBe("waitingForPause");
    for (let i = 0; i < 3; i++) {
      await delay(1000);
      expect(await workflows.getInstance(id)).toEqual(done);
    }
  },
);

test(
  "terminate ends an active instance and records the source in the step log",
  billable,
  async () => {
    const { at } = await ready();
    const id = instance(at, "stop");
    await workflows.createInstance({ ...id, params: { wait: true } });
    await waiting(id);
    for (const change of [
      {},
      { status: "invalid" },
      { status: "restart", from: {} },
      { status: "restart", from: { name: "echo", count: 0 } },
      { status: "restart", from: { name: "echo", type: "step" } },
      { status: "terminate", rollback: "no" },
    ]) {
      await invalid(
        workflows.changeInstanceStatus({ ...id, ...change } as never),
      );
    }
    const response = await workflows.changeInstanceStatus({
      ...id,
      status: "terminate",
      rollback: false,
    });
    expect(response.timestamp).toEqual(timestamp);
    const stopped = await status(id, "terminated");
    expect(stopped).toMatchObject({
      rollback: null,
      end: timestamp,
      success: false,
    });
    expect(stopped.steps.at(-1)).toMatchObject({
      type: "termination",
      trigger: { source: "api" },
    });
    await lateEvent(
      workflows.sendEvent({ ...id, event_type: "unlock", body: {} }),
    );
    const page = await until(
      () => workflows.listInstances({ ...at, status: "terminated" }),
      (p) => p.result.length === 1,
    );
    expect(page.result[0]).toMatchObject({
      id: id.instance_id,
      ended_on: timestamp,
      status: "terminated",
    });
  },
);

test(
  "batch termination counts active executions, ignores missing and finished IDs and leaves a control running",
  billable,
  async () => {
    const { at } = await ready();
    const ids = ["first", "second", "control", "finished"];
    await workflows.createInstances({
      ...at,
      body: ids.map((instance_id) => ({
        instance_id,
        params: { wait: instance_id !== "finished" },
      })),
    });
    for (const name of ids.slice(0, 3)) await waiting(instance(at, name));
    await status(instance(at, "finished"), "complete");
    const request = { ...at, body: ["first", "second", "missing", "finished"] };
    expect(await workflows.terminateInstances(request)).toEqual({
      status: "ok",
      instancesTerminated: 2,
    });
    for (const name of ["first", "second"])
      await status(instance(at, name), "terminated");
    expect((await workflows.getInstance(instance(at, "finished"))).status).toBe(
      "complete",
    );
    expect(await workflows.terminateInstances(request)).toEqual({
      status: "ok",
      instancesTerminated: 0,
    });
    const control = instance(at, "control");
    await workflows.sendEvent({
      ...control,
      event_type: "unlock",
      body: { kept: true },
    });
    expect((await status(control, "complete")).output).toEqual({ kept: true });
  },
);

test(
  "pause, resume and terminate accept options for other status changes",
  billable,
  async () => {
    const { at } = await ready();
    const id = instance(at, "variants");
    const from = { name: "echo" };
    await workflows.createInstance({ ...id, params: { wait: true } });
    const before = await waiting(id);
    await workflows.changeInstanceStatus({
      ...id,
      status: "pause",
      from,
      rollback: true,
    });
    expect((await status(id, "paused")).steps).toEqual(before.steps);
    await workflows.changeInstanceStatus({
      ...id,
      status: "resume",
      from,
      rollback: true,
    });
    const active = await until(
      () => workflows.getInstance(id),
      (detail) => ["running", "waiting"].includes(detail.status),
    );
    expect(active.steps).toEqual(before.steps);
    await workflows.changeInstanceStatus({ ...id, status: "terminate", from });
    const stopped = await status(id, "terminated");
    expect(stopped.steps[0]).toEqual(before.steps[0]);
    expect(stopped.rollback).toBeNull();
  },
);
