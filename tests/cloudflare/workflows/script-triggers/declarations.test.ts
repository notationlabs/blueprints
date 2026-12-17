import { expect, onTestFinished, test } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectLeftOut } from "../../../helpers.ts";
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
import { create, host, reserve, workers } from "../fixtures.ts";

async function owner(script_name: string) {
  const at = { ...account, script_name };
  const empty = { script_name, triggers: [] };
  expect(await workflows.getScriptTriggers(at)).toEqual(empty);
  onTestFinished(async () => {
    await workflows.deleteScriptTriggers(at);
    expect(await workflows.getScriptTriggers(at)).toEqual(empty);
  });
  return at;
}

async function fixture() {
  const { at: workflow, worker, input } = await create();
  const { script_name, workflow_name } = input;
  const at = await owner(script_name);
  const target = { type: "workflow" as const, script_name, workflow_name };
  const event = {
    type: "cf.artifacts.repo.created",
    filter: { repo_name: uniqueName() },
    targets: [target],
  };
  return { at, worker, workflow, event, target };
}

test("a script without declarations reads as an empty collection even if the script is missing", async () => {
  const at = { ...account, script_name: uniqueName() };
  expect(await workflows.getScriptTriggers(at)).toEqual({
    script_name: at.script_name,
    triggers: [],
  });
  expect(await workflows.deleteScriptTriggers(at)).toEqual({ deleted: 0 });
});

test(
  "PATCH adds declarations, PUT replaces them and empty arrays have different effects",
  billable,
  async () => {
    const { at, event, target } = await fixture();
    const second = {
      ...event,
      type: "cf.artifacts.repo.deleted",
      filter: { repo_name: uniqueName() },
    };
    const expected = (...triggers: (typeof event)[]) => ({
      script_name: at.script_name,
      triggers,
    });
    expect(await workflows.addScriptTriggers({ ...at, body: [event] })).toEqual(
      expected(event),
    );
    expect(await workflows.getScriptTriggers(at)).toEqual(expected(event));
    const added = await workflows.addScriptTriggers({
      ...at,
      body: [second, event],
    });
    expect(added.triggers).toHaveLength(2);
    expect(added.triggers).toEqual(expect.arrayContaining([event, second]));
    expect(await workflows.getScriptTriggers(at)).toEqual(added);
    expect(await workflows.addScriptTriggers({ ...at, body: [] })).toEqual(
      added,
    );
    expect(await workflows.getScriptTriggers(at)).toEqual(added);
    const repeated = { ...second, targets: [target, target] };
    expect(
      await workflows.replaceScriptTriggers({
        ...at,
        body: [repeated, second],
      }),
    ).toEqual(expected(second));
    expect(await workflows.getScriptTriggers(at)).toEqual(expected(second));
    expect(await workflows.replaceScriptTriggers({ ...at, body: [] })).toEqual(
      expected(),
    );
    expect(await workflows.getScriptTriggers(at)).toEqual(expected());
    const replaced = await workflows.replaceScriptTriggers({
      ...at,
      body: [event, second],
    });
    expect(replaced.triggers).toHaveLength(2);
    expect(replaced.triggers).toEqual(expect.arrayContaining([event, second]));
    expect(await workflows.deleteScriptTriggers(at)).toEqual({ deleted: 2 });
    expect(await workflows.getScriptTriggers(at)).toEqual(expected());
    expect(await workflows.deleteScriptTriggers(at)).toEqual({ deleted: 0 });
  },
);

test(
  "both trigger setters reject missing members, unknown event types, invalid filters and missing workflows",
  billable,
  async () => {
    const { at, event, target } = await fixture();
    const baseline = await workflows.replaceScriptTriggers({
      ...at,
      body: [event],
    });
    expect(baseline.triggers).toEqual([event]);
    const other = await host();
    for (const write of [
      workflows.replaceScriptTriggers,
      workflows.addScriptTriggers,
    ]) {
      const newEvent = { ...event, filter: { repo_name: uniqueName() } };
      await invalid(write(at as never));
      for (const value of [
        { type: undefined },
        { type: "invalid" },
        { targets: undefined },
        { targets: [] },
        { filter: { unknown: true } },
        ...[
          { script_name: undefined },
          { workflow_name: undefined },
          { type: undefined },
          { type: "queue" },
          { script_name: other.script_name },
        ].map((changes) => ({ targets: [{ ...target, ...changes }] })),
      ]) {
        await invalid(
          write({ ...at, body: [{ ...newEvent, ...value }] } as never),
        );
      }
      await missing(
        write({
          ...at,
          body: [
            newEvent,
            {
              ...newEvent,
              targets: [{ ...target, workflow_name: uniqueName() }],
            },
          ],
        }),
      );
      expect(await workflows.getScriptTriggers(at)).toEqual(baseline);
    }
  },
);

test(
  "declarations survive immediate reads after target and owner deletion",
  billable,
  async () => {
    const { at, worker, workflow, event } = await fixture();
    const another = await reserve();
    await workflows.putWorkflow({
      ...another,
      script_name: worker.script_name,
      class_name: "Other",
    });
    const secondTarget = {
      ...event.targets[0],
      workflow_name: another.workflow_name,
    };
    const result = await workflows.replaceScriptTriggers({
      ...at,
      body: [{ ...event, targets: [...event.targets, secondTarget] }],
    });
    expect(result.triggers).toHaveLength(1);
    expect(result.triggers[0].targets).toHaveLength(2);
    expect(result.triggers[0].targets).toEqual(
      expect.arrayContaining([...event.targets, secondTarget]),
    );
    await workflows.deleteWorkflow(workflow);
    await missing(workflows.getWorkflow(workflow));
    expect(await workflows.getScriptTriggers(at)).toEqual(result);
    await workers.deleteWorker(worker.at);
    expect(await workflows.getScriptTriggers(at)).toEqual(result);
  },
);

test(
  "one declaration can group two destinations and deletion counts both targets",
  billable,
  async () => {
    const { at, worker, event, target } = await fixture();
    const another = await reserve();
    await workflows.putWorkflow({
      ...another,
      script_name: worker.script_name,
      class_name: "Other",
    });
    const second = { ...target, workflow_name: another.workflow_name };
    await workflows.replaceScriptTriggers({ ...at, body: [event] });
    const added = await workflows.addScriptTriggers({
      ...at,
      body: [{ ...event, targets: [second] }],
    });
    expect(added.triggers).toHaveLength(1);
    expect(added.triggers[0].targets).toHaveLength(2);
    expect(added.triggers[0].targets).toEqual(
      expect.arrayContaining([target, second]),
    );
    expect(await workflows.getScriptTriggers(at)).toEqual(added);
    expect(await workflows.deleteScriptTriggers(at)).toEqual({ deleted: 2 });
  },
);

test(
  "a script can declare a target hosted by a different Worker",
  billable,
  async () => {
    const { at: hosted, event } = await fixture();
    const ownerWorker = await host();
    const other = await owner(ownerWorker.script_name);
    for (const write of [
      workflows.replaceScriptTriggers,
      workflows.addScriptTriggers,
    ]) {
      const result = await write({ ...other, body: [event] });
      expect(result).toEqual({
        script_name: ownerWorker.script_name,
        triggers: [event],
      });
      expect(await workflows.getScriptTriggers(other)).toEqual(result);
      expect((await workflows.getScriptTriggers(hosted)).triggers).toEqual([]);
      await workflows.deleteScriptTriggers(other);
    }
  },
);

test(
  "both setters can register a target even when the owning script does not exist",
  billable,
  async () => {
    const { event } = await fixture();
    const at = await owner(uniqueName());
    await expectAbsentWorker();
    async function expectAbsentWorker() {
      expectError(
        await failure(
          workers.getWorker({ ...account, worker_id: at.script_name }),
        ),
        CloudflareNotFoundError,
        {
          code: "10007",
          status: 404,
          message: "This Worker does not exist on your account.",
        },
      );
    }
    for (const set of [
      workflows.replaceScriptTriggers,
      workflows.addScriptTriggers,
    ]) {
      const written = await set({ ...at, body: [event] });
      expect(written).toEqual({
        script_name: at.script_name,
        triggers: [event],
      });
      const read = await workflows.getScriptTriggers(at);
      expect(read).toEqual(written);
      const deleted = await workflows.deleteScriptTriggers(at);
      expect(deleted).toEqual({ deleted: 1 });
      expectLeftOut({ written, read, deleted }, account);
    }
    await expectAbsentWorker();
  },
);
