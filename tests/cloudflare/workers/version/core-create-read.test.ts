import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  createVersion,
  createWorker,
  getVersion,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
  type Version,
} from "../helpers.ts";
import { deployments, eventually } from "./core-helpers.ts";

// One Worker with three versions: the first is deployed, the other two
// aren't.

const name = workerName("core-read");
const sources = ["one", "two", "three"].map(
  (text) => `export default { fetch() { return new Response("${text}") } }`,
);
let v1: Version, v2: Version, v3: Version;

beforeAll(async () => {
  await createWorker(name);
  v1 = await createVersion(name, {
    ...modules(sources[0]!),
    compatibility_flags: ["nodejs_compat"],
    annotations: { "workers/message": "first", "workers/tag": "v1.0.0" },
  });
  v2 = await createVersion(name, modules(sources[1]!), { deploy: false });
  v3 = await createVersion(name, modules(sources[2]!), { deploy: false });
});

afterAll(removeWorkers);

const list = (query: { page?: number; per_page?: number } = {}) =>
  workers.listVersions({ account_id: accountId, worker_id: name, ...query });

test("version numbers count from 1", () => {
  expect([v1.number, v2.number, v3.number]).toEqual([1, 2, 3]);
});

test("a version created without deploy creates no deployment", async () => {
  // The deployment of the first version is listed, and the versions that
  // were created after it are readable, so the list has caught up with them.
  await eventually(async () =>
    expect((await getVersion(name, v3.id)).id).toBe(v3.id),
  );
  const found = await eventually(async () => {
    const found = await deployments(name);
    expect(found).toHaveLength(1);
    return found;
  });
  expect(found[0]!.versions).toEqual([{ version_id: v1.id, percentage: 100 }]);
});

test("a version created with deploy has a deployment that sends all of the traffic to it", async () => {
  const [deployment] = await eventually(async () => {
    const found = await deployments(name);
    expect(found).toHaveLength(1);
    return found;
  });
  expect(deployment).toMatchObject({
    strategy: "percentage",
    versions: [{ version_id: v1.id, percentage: 100 }],
    annotations: { "workers/triggered_by": "deployment" },
    source: "api",
  });
});

test("listVersions lists the newest version first", async () => {
  await eventually(async () =>
    expect((await list()).result.map((v) => v.id)).toEqual([
      v3.id,
      v2.id,
      v1.id,
    ]),
  );
});

test("listVersions pages with page and per_page, and result_info counts the page and all of the versions", async () => {
  await eventually(async () => {
    const pages = await Promise.all(
      [1, 2, 3].map((page) => list({ page, per_page: 2 })),
    );
    expect(pages.map((p) => p.result.map((v) => v.id))).toEqual([
      [v3.id, v2.id],
      [v1.id],
      [],
    ]);
    expect(pages.map((p) => p.result_info)).toEqual([
      { page: 1, per_page: 2, count: 2, total_count: 3 },
      { page: 2, per_page: 2, count: 1, total_count: 3 },
      { page: 3, per_page: 2, count: 0, total_count: 3 },
    ]);
  });
});

test("getLatestVersion returns the newest version, not the deployed one", async () => {
  await eventually(async () =>
    expect(
      (
        await workers.getLatestVersion({
          account_id: accountId,
          worker_id: name,
        })
      ).id,
    ).toBe(v3.id),
  );
});

test("getVersion returns modules only with include=modules, with the content as sent", async () => {
  expect(await getVersion(name, v2.id)).not.toHaveProperty("modules");
  expect(
    (await getVersion(name, v2.id, { withModules: true })).modules,
  ).toEqual(modules(sources[1]!).modules);
});

test("getLatestVersion returns modules only with include=modules", async () => {
  const latest = (include?: "modules") =>
    workers.getLatestVersion({
      account_id: accountId,
      worker_id: name,
      include,
    });
  expect(await latest()).not.toHaveProperty("modules");
  expect((await latest("modules")).modules).toEqual(
    modules(sources[2]!).modules,
  );
});

test("listVersions doesn't return modules", async () => {
  const { result } = await list();
  expect(result.length).toBeGreaterThan(0);
  for (const version of result) expect(version).not.toHaveProperty("modules");
});

test("compatibility_date and compatibility_flags read back as sent", async () => {
  const read = await getVersion(name, v1.id);
  expect(read.compatibility_date).toBe("2025-08-06");
  expect(read.compatibility_flags).toEqual(["nodejs_compat"]);
});

test("compatibility_flags read back in the order sent", async () => {
  // Neither in alphabetical order nor its reverse.
  const flags = [
    "nodejs_compat",
    "allow_custom_ports",
    "global_fetch_strictly_public",
  ];
  const version = await createVersion(
    name,
    { ...modules(sources[0]!), compatibility_flags: flags },
    { deploy: false },
  );
  expect(version.compatibility_flags).toEqual(flags);
  const read = await eventually(() => getVersion(name, version.id));
  expect(read.compatibility_flags).toEqual(flags);
});

test("a version without compatibility_flags reads back without the member", async () => {
  expect(await getVersion(name, v2.id)).not.toHaveProperty(
    "compatibility_flags",
  );
});

test("workers/message and workers/tag are stored and returned by every read", async () => {
  const annotations = {
    "workers/message": "first",
    "workers/tag": "v1.0.0",
    "workers/triggered_by": "create_version_api",
  };
  expect(v1.annotations).toEqual(annotations);
  expect((await getVersion(name, v1.id)).annotations).toEqual(annotations);
  const listed = (await list()).result.find((v) => v.id === v1.id);
  expect(listed?.annotations).toEqual(annotations);
});

test("createVersion sets workers/triggered_by to create_version_api and ignores a value that the request sends", async () => {
  const version = await createVersion(
    name,
    { ...modules(okCode), annotations: { "workers/triggered_by": "test" } },
    { deploy: false },
  );
  expect(version.annotations).toEqual({
    "workers/triggered_by": "create_version_api",
  });
});

test("a workers/message longer than 1000 bytes is cut to 997 bytes and an ellipsis, not refused", async () => {
  const version = await createVersion(
    name,
    {
      ...modules(okCode),
      annotations: { "workers/message": "x".repeat(1500) },
    },
    { deploy: false },
  );
  expect(version.annotations).toMatchObject({
    "workers/message": `${"x".repeat(997)}...`,
  });
});
