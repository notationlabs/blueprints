import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { account, billable, workflows } from "../helpers.ts";
import { gone, instance, ready, status, waiting } from "./helpers.ts";

test(
  "both launch methods accept a hint outside the jurisdiction and omit placement and retention from instance responses",
  billable,
  async () => {
    const { at, result } = await ready({ jurisdiction: "eu" });
    const options = {
      location_hint: "wnam" as const,
      instance_retention: {
        success_retention: "3 hours",
        error_retention: "90 minutes",
      },
    };
    const params = { wait: true };
    const one = await workflows.createInstance({
      ...at,
      ...options,
      instance_id: "one",
      params,
    });
    const two = await workflows.createInstances({
      ...at,
      body: [{ ...options, instance_id: "two", params }],
    });
    expect(one).toMatchObject({
      status: "queued",
      version_id: result.version_id,
    });
    expect(two).toMatchObject([
      { status: "queued", version_id: result.version_id },
    ]);
    const a = instance(at, "one"),
      b = instance(at, "two");
    const initial = await waiting(a);
    await waiting(b);
    const subscription = await workflows.createSubscriptionToken(a);
    const step = await workflows.getInstanceStep({
      ...a,
      name: "echo-1",
      type: "step",
    });
    const event = await workflows.sendEvent({
      ...a,
      event_type: "unlock",
      body: { ok: true },
    });
    const changed = await workflows.changeInstanceStatus({
      ...b,
      status: "terminate",
    });
    const first = await status(a, "complete");
    const second = await status(b, "terminated");
    const list = await workflows.listInstances(at);
    expect(list.result).toHaveLength(2);
    const terminated = await workflows.terminateInstances({
      ...at,
      body: ["one", "two"],
    });
    const deleted = await workflows.deleteInstance(a);
    const batch = await workflows.deleteInstances({
      ...at,
      instances: ["two"],
    });
    expect(batch.deleted).toEqual([{ id: "two" }]);
    expectLeftOut(
      {
        one,
        two,
        initial,
        subscription,
        step,
        event,
        changed,
        first,
        second,
        list,
        terminated,
        deleted,
        batch,
      },
      {
        ...account,
        workflow_name: at.workflow_name,
        ...options,
        ...options.instance_retention,
      },
      [10800000, 5400000],
    );
    await gone(a);
    await gone(b);
    expect((await workflows.getWorkflow(at)).jurisdiction).toBe("eu");
  },
);

test(
  "the create endpoints accept numeric and long retention values beyond workflow configuration bounds",
  billable,
  async () => {
    const { at } = await ready();
    const values = [-1, 0, "80 days"];
    for (const [index, duration] of values.entries()) {
      const instance_retention = { error_retention: duration };
      const id = instance(at, "value-" + index);
      const one = await workflows.createInstance({ ...id, instance_retention });
      const batch = await workflows.createInstances({
        ...at,
        body: [{ instance_id: "batch-" + index, instance_retention }],
      });
      expect(one).toMatchObject({ id: id.instance_id, status: "queued" });
      expect(batch).toMatchObject([{ id: "batch-" + index, status: "queued" }]);
    }
    for (const index of values.keys()) {
      for (const prefix of ["value-", "batch-"]) {
        expect(
          (await status(instance(at, prefix + index), "complete")).success,
        ).toBe(true);
      }
    }
  },
);
