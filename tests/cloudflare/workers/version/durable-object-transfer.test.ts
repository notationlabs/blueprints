import { test, expect, afterAll } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  code,
  count,
  createVersion,
  createWorker,
  doBinding,
  expectError,
  failure,
  getVersion,
  latestVersion,
  live,
  modules,
  namespaces,
  okCode,
  settledNamespaces,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";
import { deployments, eventually } from "./core-helpers.ts";

afterAll(removeWorkers);

const expecting = (from: string) => ({
  type: "durable-object",
  storage: "sqlite",
  state: "expecting-transfer",
  transfer_from: from,
});

const transferred = (to: string) => ({
  type: "durable-object",
  state: "transferred",
  transferred_to: to,
});

// A source Worker that hosts X, whose object has served one request, and a
// target Worker with no versions.
async function pair(label: string) {
  const source = workerName(`${label}-from`);
  const target = workerName(`${label}-to`);
  const from = await createWorker(source, { subdomain: { enabled: true } });
  const to = await createWorker(target, { subdomain: { enabled: true } });
  await createVersion(source, {
    ...modules(code("X")),
    exports: { X: live },
    bindings: [
      doBinding("X"),
      { type: "secret_text", name: "SECRET", text: "value" },
    ],
  });
  expect(await count(from.subdomain.url!, "X")).toBe(1);
  const before = (
    await settledNamespaces([source], (f) =>
      expect(f[`${source}:X`]).toBeDefined(),
    )
  )[`${source}:X`]!;
  return { source, target, targetUrl: to.subdomain.url!, before };
}

test("versions move a namespace and its objects to another Worker in three steps", async () => {
  const { source, target, targetUrl, before } = await pair("transfer");

  // 1. The target expects the namespace. It can't bind the class yet.
  expectError(
    await failure(
      createVersion(target, {
        ...modules(code("X")),
        exports: { X: expecting(source) },
        bindings: [doBinding("X")],
      }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10061",
      status: 400,
      message:
        "Cannot create binding for class 'X' because it is not currently configured to implement Durable Objects. Configure a migration in your configuration to add this class.",
    },
  );
  const expectingVersion = await createVersion(target, {
    ...modules(code("X")),
    exports: { X: expecting(source) },
  });
  expect(expectingVersion.exports_reconciliation?.transfer_pending).toEqual([
    { class: "X", from: source },
  ]);
  expect((await namespaces(source, target))[`${source}:X`]!.id).toBe(before.id);

  // 2. The source commits the move with a `transferred` tombstone. The class
  // can stay in its code.
  const commit = await createVersion(source, {
    ...modules(code("X")),
    exports: { X: transferred(target) },
    bindings: [{ type: "inherit", name: "SECRET" }],
  });
  expect(commit.exports_reconciliation?.transferred).toEqual([
    { class: "X", to: target, phase: "committed" },
  ]);
  expect(commit.exports_reconciliation?.info).toContainEqual(
    expect.objectContaining({
      class: "X",
      scenario: "tombstone_class_still_in_code",
    }),
  );
  const moved = await settledNamespaces([source, target], (f) => {
    expect(f[`${source}:X`]).toBeUndefined();
    expect(f[`${target}:X`]).toBeDefined();
  });
  expect(moved[`${target}:X`]!.id).toBe(before.id);

  // 3. The target declares the class live and binds it.
  const done = await createVersion(target, {
    ...modules(code("X")),
    exports: { X: live },
    bindings: [doBinding("X")],
  });
  expect(done.exports_reconciliation?.info).toContainEqual(
    expect.objectContaining({
      class: "X",
      scenario: "transfer_receive_cleanup_complete",
    }),
  );
  // The object kept its storage: its count carries on from the source's.
  expect(await count(targetUrl, "X", 1)).toBe(2);
});

test("the source can commit with a version made from its last version's modules, without its code", async () => {
  const { source, target, before } = await pair("rebuild");
  await createVersion(target, {
    ...modules(code("X")),
    exports: { X: expecting(source) },
  });
  const last = await latestVersion(source);
  const withModules = await getVersion(source, last.id, { withModules: true });
  // Each binding is inherited by name, except the binding of the class that
  // moves.
  const bindings = last
    .bindings!.filter((binding) => binding.class_name !== "X")
    .map((binding) => ({ type: "inherit", name: binding.name }));
  const commit = await createVersion(source, {
    compatibility_date: withModules.compatibility_date,
    main_module: withModules.main_module,
    modules: withModules.modules,
    exports: { X: transferred(target) },
    bindings,
  });
  expect(commit.exports_reconciliation?.transferred).toEqual([
    { class: "X", to: target, phase: "committed" },
  ]);
  expect(commit.bindings).toEqual([{ name: "SECRET", type: "secret_text" }]);
  const moved = await settledNamespaces([source, target], (f) =>
    expect(f[`${target}:X`]).toBeDefined(),
  );
  expect(moved[`${target}:X`]!.id).toBe(before.id);
});

test("the legacy settings PATCH makes a version from the latest one and deploys it", async () => {
  const name = workerName("settings-version");
  await createWorker(name);
  const first = await createVersion(name, modules(okCode));
  await workers.editScriptSettings({
    account_id: accountId,
    script_name: name,
    settings: { compatibility_flags: ["nodejs_compat"] },
  });
  const made = await eventually(async () => {
    const newest = await latestVersion(name);
    expect(newest.id).not.toBe(first.id);
    return newest;
  });
  expect(made.annotations).toEqual({ "workers/triggered_by": "upload" });
  expect(made.compatibility_flags).toEqual(["nodejs_compat"]);
  // The new version keeps the latest one's code.
  const withModules = await getVersion(name, made.id, { withModules: true });
  expect(withModules.main_module).toBe("index.mjs");
  expect(withModules.modules).toEqual(modules(okCode).modules);

  const [deployment] = await eventually(async () => {
    const found = await deployments(name);
    expect(found).toHaveLength(2);
    return found;
  });
  expect(deployment).toMatchObject({
    versions: [{ version_id: made.id, percentage: 100 }],
    annotations: {
      "workers/message": "Automatic deployment on upload.",
      "workers/triggered_by": "upload",
    },
  });
});

test("the source can commit with the legacy settings PATCH, which repoints its binding to the target", async () => {
  const { source, target, before } = await pair("patch");
  await createVersion(target, {
    ...modules(code("X")),
    exports: { X: expecting(source) },
  });
  const form = new FormData();
  form.set("settings", JSON.stringify({ exports: { X: transferred(target) } }));
  const { result } = await call<{
    result: { bindings: Record<string, unknown>[] };
  }>("PATCH /accounts/{account_id}/workers/scripts/{script_name}/settings", {
    path: { account_id: accountId, script_name: source },
    raw: form,
  });
  expect(result.bindings).toContainEqual({
    type: "durable_object_namespace",
    name: "X",
    class_name: "X",
    script_name: target,
    namespace_id: before.id,
  });
  const moved = await settledNamespaces([source, target], (f) =>
    expect(f[`${target}:X`]).toBeDefined(),
  );
  expect(moved[`${target}:X`]!.id).toBe(before.id);
});
