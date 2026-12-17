import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vitest";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account,
  expectError,
  failure,
  missing,
  uniqueName,
  workflows,
} from "../helpers.ts";
import {
  create,
  definition,
  host,
  reserve,
  timestamp,
  until,
  uuid,
  workers,
} from "../fixtures.ts";

test("PUT reuses an identical version and preserves workflow identity when the class and host change", async () => {
  const { at, input, result, worker } = await create();
  const { workflow_name: name } = at;
  expect(result).toEqual({
    id: uuid,
    name,
    script_name: input.script_name,
    class_name: "Echo",
    version_id: uuid,
    created_on: timestamp,
    modified_on: timestamp,
  });
  expect(new Set([result.id, result.version_id, worker.version.id]).size).toBe(
    3,
  );
  const { version_id, ...definition } = result;
  const before = await workflows.getWorkflow(at);
  expect(before).toEqual({
    ...definition,
    triggered_on: null,
    instances: {
      queued: 0,
      running: 0,
      paused: 0,
      errored: 0,
      terminated: 0,
      complete: 0,
      unknown: 0,
      waitingForPause: 0,
      waiting: 0,
      rollingBack: 0,
    },
  });
  const list = await workflows.listWorkflows({ ...account, search: name });
  expect(list).toEqual({
    result: [before],
    result_info: {
      count: 1,
      total_count: 1,
      total_pages: 1,
      page: 1,
      per_page: 10,
    },
  });
  await delay(1000);
  expect(await workflows.putWorkflow(input)).toEqual(result);
  const repeated = await workflows.getWorkflow(at);
  expect(repeated).toEqual({ ...before, modified_on: timestamp });
  expect(Date.parse(repeated.modified_on)).toBeGreaterThan(
    Date.parse(before.modified_on),
  );
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    version_id,
  ]);
  const other = await host();
  let previous = repeated;
  const ids = new Set([version_id]);
  for (const script_name of [worker.script_name, other.script_name]) {
    await delay(1000);
    const next = { ...input, script_name, class_name: "Other" };
    const changed = await workflows.putWorkflow(next);
    expect(changed).toMatchObject({
      id: result.id,
      name,
      created_on: result.created_on,
      script_name,
      class_name: "Other",
      version_id: uuid,
    });
    expect(changed.modified_on).toBe(previous.modified_on);
    ids.add(changed.version_id);
    const read = await workflows.getWorkflow(at);
    expect(read).toEqual({
      ...previous,
      modified_on: timestamp,
      script_name,
      class_name: "Other",
    });
    expect(Date.parse(read.modified_on)).toBeGreaterThan(
      Date.parse(previous.modified_on),
    );
    expect(
      (await workflows.listWorkflows({ ...account, search: name })).result,
    ).toEqual([read]);
    previous = read;
  }
  expect(ids.size).toBe(3);
});

test("deleting a workflow leaves the Worker deployed and reusing its name assigns new IDs", async () => {
  const { at, worker, input } = await definition();
  await missing(workflows.deleteWorkflow(at));
  const first = await workflows.putWorkflow(input);
  expect(await workflows.deleteWorkflow(at)).toEqual({ status: "ok" });
  await missing(workflows.getWorkflow(at));
  await missing(workflows.deleteWorkflow(at));
  expect(
    (await workflows.listWorkflows({ ...account, search: at.workflow_name }))
      .result,
  ).toEqual([]);
  expect((await workers.getWorker(worker.at)).name).toBe(worker.script_name);
  expect(
    (await workers.getVersion({ ...worker.at, version_id: worker.version.id }))
      .id,
  ).toBe(worker.version.id);
  const second = await workflows.putWorkflow(input);
  expect(second.name).toBe(first.name);
  expect(second.id).not.toBe(first.id);
  expect(second.version_id).not.toBe(first.version_id);
  expect((await workflows.getWorkflow(at)).id).toBe(second.id);
});

test("deleting the Worker leaves a workflow marked script_deleted in detail and search", async () => {
  const { at, worker, result } = await create();
  const available = await workflows.getWorkflow(at);
  expect(available).not.toHaveProperty("script_deleted");
  await workers.deleteWorker(worker.at);
  const orphan = await until(
    () => workflows.getWorkflow(at),
    (w) => w.script_deleted === true,
  );
  expect(orphan).toMatchObject({
    id: result.id,
    script_name: worker.script_name,
    script_deleted: true,
  });
  const found = await until(
    () => workflows.listWorkflows({ ...account, search: at.workflow_name }),
    (p) => p.result[0]?.script_deleted === true,
  );
  expect(found.result).toEqual([orphan]);
});

test("jurisdiction persists when repeated or omitted and cannot be changed or added later", async () => {
  const { at, input, result } = await create({ jurisdiction: "eu" });
  expect(result.jurisdiction).toBe("eu");
  const refused = async (update: typeof input) => {
    expectError(
      await failure(workflows.putWorkflow(update)),
      CloudflarePreconditionError,
      {
        status: 409,
        code: "10209",
        message: "workflows.api.error.workflow.jurisdiction_immutable",
      },
    );
  };
  for (const jurisdiction of ["eu", undefined] as const) {
    const put = await workflows.putWorkflow({
      ...input,
      jurisdiction,
      class_name: jurisdiction ? "Echo" : "Other",
    });
    expect(put).toMatchObject({ id: result.id, jurisdiction: "eu" });
    expect((await workflows.getWorkflow(at)).jurisdiction).toBe("eu");
    expect(
      (await workflows.listWorkflows({ ...account, search: at.workflow_name }))
        .result[0].jurisdiction,
    ).toBe("eu");
  }
  const before = await workflows.getWorkflow(at);
  await refused({ ...input, jurisdiction: "us" });
  expect(await workflows.getWorkflow(at)).toEqual(before);
  const open = await reserve();
  const unrestricted = { ...input, ...open, jurisdiction: undefined };
  expect(await workflows.putWorkflow(unrestricted)).not.toHaveProperty(
    "jurisdiction",
  );
  await refused({ ...unrestricted, jurisdiction: "eu" });
  expect(await workflows.getWorkflow(open)).not.toHaveProperty("jurisdiction");
});

test("search matches a case-insensitive substring and uses numbered pages", async () => {
  const worker = await host();
  const token = uniqueName();
  const names = ["a", "b"].map((prefix) => prefix + "_" + token);
  for (const name of names) {
    const at = await reserve(name);
    await workflows.putWorkflow({
      ...at,
      script_name: worker.script_name,
      class_name: "Echo",
    });
  }
  const list = (page: number) =>
    workflows.listWorkflows({
      ...account,
      search: token.toUpperCase().slice(0, -1),
      per_page: 1,
      page,
    });
  const found = [];
  for (const page of [1, 2, 3]) {
    const response = await list(page);
    expect(response.result_info).toEqual({
      page,
      per_page: 1,
      count: page === 3 ? 0 : 1,
      total_count: 2,
      total_pages: 2,
    });
    found.push(...response.result.map((w) => w.name));
  }
  expect(found.sort()).toEqual(names);
});
