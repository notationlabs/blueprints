import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  COMPATIBILITY_DATE,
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

// The tests run in order, each patching the version that the test before it
// made.

const name = workerName("core-patch");
let base: Version;

const plain = (text: string) => ({ type: "plain_text", name: "P", text });
const secret = { type: "secret_text", name: "S" };

/**
 * Patches the latest version once `/versions/latest` returns the newest one,
 * since a patch applies to the version that it returns.
 */
async function patch(
  newest: string,
  body: Record<string, unknown>,
  { deploy = false } = {},
): Promise<Version> {
  await eventually(async () =>
    expect(
      (
        await workers.getLatestVersion({
          account_id: accountId,
          worker_id: name,
        })
      ).id,
    ).toBe(newest),
  );
  return (await workers.patchLatestVersion({
    account_id: accountId,
    worker_id: name,
    ...(deploy ? { deploy } : {}),
    ...body,
  } as never)) as Version;
}

let last: Version;

beforeAll(async () => {
  await createWorker(name);
  base = await createVersion(name, {
    ...modules(okCode),
    bindings: [plain("1"), { ...secret, text: "s" }],
    compatibility_flags: ["nodejs_compat"],
    limits: { cpu_ms: 100 },
    annotations: { "workers/message": "base", "workers/tag": "t1" },
  });
  last = base;
});

afterAll(removeWorkers);

test("an empty patch creates the next version, which keeps the bindings, secrets, modules and settings", async () => {
  last = await patch(last.id, {});
  expect(last.number).toBe(base.number + 1);
  const read = await eventually(() =>
    getVersion(name, last.id, { withModules: true }),
  );
  expect(read).toMatchObject({
    main_module: "index.mjs",
    modules: modules(okCode).modules,
    compatibility_date: COMPATIBILITY_DATE,
    compatibility_flags: ["nodejs_compat"],
    limits: { cpu_ms: 100 },
    bindings: [plain("1"), secret],
  });
});

test("a patch doesn't keep the latest version's workers/message and workers/tag, and sets workers/triggered_by to create_version_api", async () => {
  // `last` was patched from a version with a message and a tag.
  expect(last.annotations).toEqual({
    "workers/triggered_by": "create_version_api",
  });
  last = await patch(last.id, {
    annotations: {
      "workers/message": "patched",
      "workers/tag": "t2",
      "workers/triggered_by": "test",
    },
  });
  expect(last.annotations).toEqual({
    "workers/message": "patched",
    "workers/tag": "t2",
    "workers/triggered_by": "create_version_api",
  });
});

test("a patch applies to the newest version, not the deployed one", async () => {
  const newest = await createVersion(
    name,
    {
      ...modules(okCode),
      bindings: [plain("2"), { type: "inherit", name: "S" }],
    },
    { deploy: false },
  );
  last = await patch(newest.id, {});
  expect(last.bindings).toEqual([plain("2"), secret]);
});

test("a patch without deploy creates no deployment, and one with deploy=true deploys the new version", async () => {
  const before = await eventually(async () => {
    const found = await deployments(name);
    expect(found).toHaveLength(1);
    return found;
  });
  expect(before[0]!.versions).toEqual([
    { version_id: base.id, percentage: 100 },
  ]);
  last = await patch(last.id, {}, { deploy: true });
  const after = await eventually(async () => {
    const found = await deployments(name);
    expect(found).toHaveLength(2);
    return found;
  });
  expect(after[0]!.versions).toEqual([
    { version_id: last.id, percentage: 100 },
  ]);
});

test("a patch with env adds the bindings that it names and keeps the others", async () => {
  last = await patch(last.id, {
    env: { Q: { type: "plain_text", text: "q" } },
  });
  expect(last.bindings).toEqual([
    plain("2"),
    { type: "plain_text", name: "Q", text: "q" },
    secret,
  ]);
});

test("a patch with env that sets a binding to null removes it", async () => {
  last = await patch(last.id, { env: { Q: null } });
  expect(last.bindings).toEqual([plain("2"), secret]);
});

test("a patch with bindings replaces the whole list, secrets too", async () => {
  last = await patch(last.id, {
    bindings: [{ type: "plain_text", name: "R", text: "r" }],
  });
  expect(last.bindings).toEqual([{ type: "plain_text", name: "R", text: "r" }]);
});

test("a patch that sets compatibility_flags and limits to null removes them", async () => {
  last = await patch(last.id, { compatibility_flags: null, limits: null });
  expect(last).not.toHaveProperty("compatibility_flags");
  expect(last).not.toHaveProperty("limits");
  expect(last.compatibility_date).toBe(COMPATIBILITY_DATE);
});

test("a patch with modules replaces the modules", async () => {
  const source = `export default { fetch() { return new Response("patched") } }`;
  last = await patch(last.id, modules(source));
  const read = await eventually(() =>
    getVersion(name, last.id, { withModules: true }),
  );
  expect(read.modules).toEqual(modules(source).modules);
});
