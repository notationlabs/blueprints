import { expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import { account, billable, invalid, workflows } from "../helpers.ts";
import { create, current, definition } from "../fixtures.ts";

test(
  "workflow reads expose schedules but version reads expose the configured limits and durations",
  billable,
  async () => {
    const month = ((new Date().getUTCMonth() + 2) % 12) + 1;
    const a = { cron: "1 2 10 " + month + " *" },
      b = { cron: "5 4 11 " + month + " *" };
    const settings = {
      limits: { steps: 333 },
      concurrency: { limit: 4321 },
      default_retention: {
        error_retention: "1 hour",
        success_retention: 180000,
      },
    };
    const { input, at, result } = await create({
      ...settings,
      schedules: [a, b],
    });
    const read = async () => {
      const detail = await workflows.getWorkflow(at);
      const list = await workflows.listWorkflows({
        ...account,
        search: at.workflow_name,
      });
      expect(list.result).toEqual([detail]);
      return detail;
    };
    const initial = await read();
    const expected = [a, b].map(({ cron }) => ({
      cron,
      next_instance: expect.stringMatching(
        new RegExp("^" + cron.replace("*", "\\*") + "-\\d{13}$"),
      ),
    }));
    expect(initial.schedules).toHaveLength(2);
    expect(initial.schedules).toEqual(expect.arrayContaining(expected));
    expect(result).not.toHaveProperty("schedules");
    const list = await workflows.listWorkflows({
      ...account,
      search: at.workflow_name,
    });
    expect(list.result).toEqual([initial]);
    expect(await current(at, result.version_id)).toMatchObject({
      ...settings,
      default_retention: {
        error_retention: 3600000,
        success_retention: 180000,
      },
    });
    await invalid(workflows.putWorkflow({ ...input, schedules: [a, a] }));
    expect((await read()).schedules).toEqual(initial.schedules);
    const replaced = await workflows.putWorkflow({ ...input, schedules: [b] });
    expect((await read()).schedules).toEqual([expected[1]]);
    expect(replaced.version_id).not.toBe(result.version_id);
    const cleared = await workflows.putWorkflow({ ...input, schedules: [] });
    expect(await read()).not.toHaveProperty("schedules");
    expect(cleared.version_id).not.toBe(replaced.version_id);
    await workflows.putWorkflow(input);
    expect((await read()).schedules).toEqual(expect.arrayContaining(expected));
    const reset = await workflows.putWorkflow({
      ...at,
      script_name: input.script_name,
      class_name: input.class_name,
    });
    expect(await read()).not.toHaveProperty("schedules");
    const version = await current(at, reset.version_id);
    expect(version).not.toHaveProperty("concurrency");
    expect(version.limits).toEqual({ steps: 10000 });
    expect(version.default_retention).toEqual(
      (await workflows.getSettings(account)).default_retention,
    );
    const restored = await workflows.putWorkflow(input);
    const removed = await workflows.deleteWorkflow(at);
    expectLeftOut(
      { result, initial, list, replaced, cleared, reset, restored, removed },
      {
        ...account,
        ...settings,
        ...settings.limits,
        ...settings.concurrency,
        ...settings.default_retention,
      },
      [
        settings.limits.steps,
        settings.concurrency.limit,
        3600000,
        settings.default_retention.success_retention,
      ],
    );
  },
);

test("empty configuration objects reset overrides and individual changes are visible on the new version", async () => {
  const { input, at } = await definition();
  const targets = [
    {
      limits: { steps: 1 },
      concurrency: { limit: 1 },
      default_retention: {
        success_retention: "1 second",
        error_retention: "1 day",
      },
    },
    {
      limits: { steps: 25000 },
      concurrency: { limit: 2 },
      default_retention: {
        success_retention: 5000,
        error_retention: "30 days",
      },
    },
  ];
  for (const [index, options] of targets.entries()) {
    const result = await workflows.putWorkflow({ ...input, ...options });
    const v = await current(at, result.version_id);
    expect(v).toMatchObject({
      ...options,
      default_retention:
        index === 0
          ? { success_retention: 1000, error_retention: 86400000 }
          : { success_retention: 5000, error_retention: 2592000000 },
    });
  }
  const reset = await workflows.putWorkflow({
    ...input,
    limits: {},
    default_retention: {},
    concurrency: {},
  });
  const version = await current(at, reset.version_id);
  expect(version).not.toHaveProperty("concurrency");
  expect(version.limits).toEqual({ steps: 10000 });
  expect(version.default_retention).toEqual(
    (await workflows.getSettings(account)).default_retention,
  );
});

test("workflow retention rejects nonpositive durations and rejects null configuration without changing the version", async () => {
  const { at, input, result } = await create({
    default_retention: { success_retention: "1 hour", error_retention: 120000 },
  });
  for (const fields of [
    { default_retention: { success_retention: 0 } },
    { default_retention: { error_retention: -1 } },
    { default_retention: { success_retention: "0 seconds" } },
    { default_retention: null },
    { limits: null },
    { concurrency: null },
    { jurisdiction: null },
  ]) {
    await invalid(workflows.putWorkflow({ ...input, ...fields } as never));
  }
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    result.version_id,
  ]);
  expect((await current(at, result.version_id)).default_retention).toEqual({
    success_retention: 3600000,
    error_retention: 120000,
  });
});
