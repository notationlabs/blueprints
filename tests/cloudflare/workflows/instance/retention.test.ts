import { expect, test } from "vitest";
import { billable, workflows } from "../helpers.ts";
import { program, until } from "../fixtures.ts";
import { gone, instance, ready, status, waiting } from "./helpers.ts";

test(
  "success retention expires completed and terminated runs while error retention expires failures",
  billable,
  async () => {
    const code = program(`
      if (event.payload?.fail) throw new Error("expected failure");
      if (event.payload?.wait) await step.waitForEvent("gate", {type:"stop",timeout:"5 minutes"});
      return true;
    `);
    const { at } = await ready(
      {
        default_retention: {
          success_retention: "1 day",
          error_retention: "1 day",
        },
      },
      code,
    );
    const onSuccess = { success_retention: "1 second" };
    const onError = { error_retention: 1000 };
    const success = instance(at, "success");
    await workflows.createInstance({
      ...success,
      instance_retention: onSuccess,
    });
    await workflows.createInstances({
      ...at,
      body: [
        {
          instance_id: "failed",
          params: { fail: true },
          instance_retention: onError,
        },
        {
          instance_id: "stopped",
          params: { wait: true },
          instance_retention: onSuccess,
        },
        { instance_id: "keep-success", instance_retention: onError },
        {
          instance_id: "keep-failed",
          params: { fail: true },
          instance_retention: onSuccess,
        },
        {
          instance_id: "keep-stopped",
          params: { wait: true },
          instance_retention: onError,
        },
      ],
    });
    for (const prefix of ["", "keep-"]) {
      expect(
        (await status(instance(at, prefix + "success"), "complete")).success,
      ).toBe(true);
      expect(
        (await status(instance(at, prefix + "failed"), "errored")).error,
      ).toMatchObject({
        message: "expected failure",
      });
      const stopped = instance(at, prefix + "stopped");
      await waiting(stopped);
      await workflows.changeInstanceStatus({ ...stopped, status: "terminate" });
      await status(stopped, "terminated");
    }
    const listed = await until(
      () => workflows.listInstances(at),
      (page) => page.result.length <= 3,
      210000,
      8000,
    );
    expect(listed.result.map((i) => i.id).sort()).toEqual([
      "keep-failed",
      "keep-stopped",
      "keep-success",
    ]);
    for (const [id, state] of [
      ["success", "complete"],
      ["failed", "errored"],
      ["stopped", "terminated"],
    ]) {
      await gone(instance(at, id));
      expect(
        (await workflows.getInstance(instance(at, "keep-" + id))).status,
      ).toBe(state);
    }
    expect((await workflows.createInstance(success)).id).toBe("success");
    expect((await status(success, "complete")).output).toBe(true);
  },
);
