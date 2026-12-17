import { expect, onTestFinished, test } from "vitest";
import { CloudflareError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  billable,
  expectError,
  failure,
  invalid,
  missing,
  uniqueName,
  workflows,
} from "../helpers.ts";
import { definition, reserve } from "../fixtures.ts";

test(
  "workflow creation validates required fields, limits, retention, jurisdiction and cron syntax",
  billable,
  async () => {
    const { input, at } = await definition();
    for (const fields of [
      { class_name: undefined },
      { script_name: undefined },
      { script_name: "" },
      { class_name: "" },
      { jurisdiction: "xx" },
      { limits: { steps: 0 } },
      { limits: { steps: 25001 } },
      { concurrency: { limit: 0 } },
      { concurrency: { limit: 50001 } },
      { default_retention: { error_retention: "tomorrow" } },
      { default_retention: { success_retention: "31 days" } },
      { schedules: [{}] },
      { schedules: [{ cron: "bad" }] },
    ]) {
      await invalid(workflows.putWorkflow({ ...input, ...fields } as never));
      await missing(workflows.getWorkflow(at));
    }
    await invalid(workflows.listWorkflows({ ...account, page: 0 }));
    await invalid(workflows.listWorkflows({ ...account, per_page: 101 }));
  },
);

test("a missing script produces an internal error but an absent class name can be stored", async () => {
  const { at, input } = await definition();
  const missingScript = async () => {
    expectError(
      await failure(
        workflows.putWorkflow({ ...input, script_name: uniqueName() }),
      ),
      CloudflareError,
      {
        status: 500,
        code: "10001",
        message: "workflows.api.error.internal_server",
      },
    );
  };
  await missingScript();
  await missing(workflows.getWorkflow(at));
  const absent = await workflows.putWorkflow({
    ...input,
    class_name: "NoSuchExport",
  });
  expect(absent.class_name).toBe("NoSuchExport");
  const stored = await workflows.getWorkflow(at);
  expect(stored).toMatchObject({
    id: absent.id,
    class_name: "NoSuchExport",
    script_name: input.script_name,
  });
  await missingScript();
  expect(await workflows.getWorkflow(at)).toEqual(stored);
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    absent.version_id,
  ]);
});

test("64-character names preserve case and underscores and a longer name fails validation", async () => {
  const { input } = await definition();
  const name = ("A_" + uniqueName()).padEnd(64, "Z");
  const at = await reserve(name);
  const response = await workflows.putWorkflow({ ...input, ...at });
  expect(response.name).toBe(name);
  expect((await workflows.getWorkflow(at)).name).toBe(name);
  expect(
    (
      await workflows.listWorkflows({ ...account, search: name.slice(0, 48) })
    ).result.map((w) => w.id),
  ).toEqual([response.id]);
  for (const length of [49, 64]) {
    expectError(
      await failure(
        workflows.listWorkflows({ ...account, search: name.slice(0, length) }),
      ),
      CloudflareError,
      {
        status: 500,
        code: "10001",
        message: "workflows.api.error.internal_server",
      },
    );
  }
  const long = { ...account, workflow_name: name + "x" };
  await invalid(
    workflows.listWorkflows({ ...account, search: long.workflow_name }),
  );
  await invalid(workflows.getWorkflow(long));
  await invalid(workflows.deleteWorkflow(long));
  await invalid(
    workflows.putWorkflow({ ...input, ...long }).then((created) => {
      onTestFinished(async () => {
        const key = { ...account, workflow_name: created.name };
        await workflows.deleteWorkflow(key);
        await missing(workflows.getWorkflow(key));
      });
      return created;
    }),
  );
  expect((await workflows.getWorkflow(at)).id).toBe(response.id);
});
