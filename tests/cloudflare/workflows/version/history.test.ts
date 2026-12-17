import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { account, invalid, missing, workflows } from "../helpers.ts";
import {
  create,
  current,
  definition,
  source,
  timestamp,
  uuid,
} from "../fixtures.ts";

test("version reads expose resolved limits and retention and preserve older configurations", async () => {
  const { at, input, result, worker } = await create();
  const settings = await workflows.getSettings(account);
  const original = await current(at, result.version_id);
  expect(original).toEqual({
    id: result.version_id,
    workflow_id: result.id,
    class_name: "Echo",
    language: "javascript",
    created_on: timestamp,
    modified_on: timestamp,
    limits: { steps: 10000 },
    has_dag: expect.any(Boolean),
    default_retention: settings.default_retention,
  });
  expect(original.id).not.toBe(worker.version.id);
  const overrides = {
    limits: { steps: 21 },
    concurrency: { limit: 4 },
    default_retention: {
      success_retention: "5 minutes",
      error_retention: 600000,
    },
  };
  const next = await workflows.putWorkflow({ ...input, ...overrides });
  const snapshot = await current(at, next.version_id);
  expect(snapshot).toMatchObject({
    ...overrides,
    id: next.version_id,
    workflow_id: result.id,
    default_retention: { success_retention: 300000, error_retention: 600000 },
  });
  const partial = await workflows.putWorkflow({
    ...input,
    default_retention: { error_retention: "2 days" },
  });
  const last = await current(at, partial.version_id);
  expect(last).toMatchObject({
    limits: original.limits,
    default_retention: {
      success_retention: original.default_retention.success_retention,
      error_retention: 172800000,
    },
  });
  expect(last).not.toHaveProperty("concurrency");
  const reverse = await workflows.putWorkflow({
    ...input,
    default_retention: { success_retention: "3 days" },
  });
  const latestVersion = await current(at, reverse.version_id);
  expect(latestVersion.default_retention).toEqual({
    success_retention: 259200000,
    error_retention: settings.default_retention!.error_retention,
  });
  const versions = [latestVersion, last, snapshot, original];
  const latest = versions.map((v) => v.id);
  expect(new Set(latest).size).toBe(4);
  const history = await workflows.listVersions(at);
  expect(history.result_info).toEqual({
    page: 1,
    per_page: 50,
    count: 4,
    total_pages: 1,
    total_count: 4,
  });
  expect(history.result.map((x) => x.id)).toEqual(latest);
  for (const [index, entry] of versions.entries()) {
    const page = await workflows.listVersions({
      ...at,
      page: index + 1,
      per_page: 1,
    });
    expect(page.result_info).toEqual({
      page: index + 1,
      per_page: 1,
      count: 1,
      total_pages: 4,
      total_count: 4,
    });
    const settings = {
      id: entry.id,
      workflow_id: result.id,
      created_on: entry.created_on,
      limits: entry.limits,
      default_retention: entry.default_retention,
      class_name: "Echo",
      language: "javascript",
    };
    const read = await current(at, entry.id);
    for (const v of [page.result[0], history.result[index], read]) {
      expect(v).toMatchObject(settings);
      expect(v.concurrency).toEqual(entry.concurrency);
    }
  }
  expect(
    (await workflows.listVersions({ ...at, page: 5, per_page: 1 })).result,
  ).toEqual([]);
});

test("a Worker deployment and a workflow PUT are separate steps in publishing a version", async () => {
  const { at, input, result, worker } = await create();
  const changed = await worker.deploy(source("second"));
  expect(changed.id).not.toBe(worker.version.id);
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    result.version_id,
  ]);
  const version = await workflows.putWorkflow(input);
  expect(version.id).toBe(result.id);
  expect(version.version_id).toEqual(uuid);
  expect(version.version_id).not.toBe(result.version_id);
  expect(version.version_id).not.toBe(changed.id);
  expect((await workflows.listVersions(at)).result.map((v) => v.id)).toEqual([
    version.version_id,
    result.version_id,
  ]);
  expect((await workflows.putWorkflow(input)).version_id).toBe(
    version.version_id,
  );
});

test("version reads distinguish a missing workflow, a missing version and malformed inputs", async () => {
  const { at, input } = await definition();
  const key = { ...at, version_id: randomUUID() };
  await missing(workflows.listVersions(at));
  for (const read of [
    workflows.getVersion,
    workflows.getVersionDag,
    workflows.getVersionGraph,
  ])
    await missing(read(key));
  await workflows.putWorkflow(input);
  for (const read of [
    workflows.getVersion,
    workflows.getVersionDag,
    workflows.getVersionGraph,
  ]) {
    await missing(read(key), "10300", "version");
    await invalid(read({ ...key, version_id: "invalid" }));
  }
  await invalid(workflows.listVersions({ ...at, per_page: 101 }));
});
