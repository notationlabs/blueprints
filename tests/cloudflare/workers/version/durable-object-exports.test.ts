import { test, expect, beforeAll, afterAll } from "vitest";
import {
  code,
  count,
  createVersion,
  createWorker,
  doBinding,
  expectReconciliationFailure,
  latestVersion,
  live,
  modules,
  namespaces,
  settledNamespaces,
  removeWorkers,
  workerName,
} from "../helpers.ts";

// A version created with `deploy=true` applies its Durable Object `exports`:
// it adds, renames and deletes the Worker's namespaces. The tests run in
// order, each on the namespaces that the one before left.

const name = workerName("do-exports");
let url: string;

beforeAll(async () => {
  const worker = await createWorker(name, { subdomain: { enabled: true } });
  url = worker.subdomain.url!;
  await createVersion(name, {
    ...modules(code("A")),
    exports: { A: live },
    bindings: [doBinding("A")],
  });
});

afterAll(removeWorkers);

test("a version that adds a class to exports creates its namespace", async () => {
  const before = await settledNamespaces([name], (f) =>
    expect(f[`${name}:A`]).toBeDefined(),
  );
  const version = await createVersion(name, {
    ...modules(code("A", "B")),
    exports: { A: live, B: live },
    bindings: [doBinding("A"), doBinding("B")],
  });
  expect(version.exports_reconciliation?.created).toEqual(["B"]);
  const after = await settledNamespaces([name], (f) =>
    expect(f[`${name}:B`]).toBeDefined(),
  );
  expect(after[`${name}:A`]!.id).toBe(before[`${name}:A`]!.id);
  expect(after[`${name}:B`]).toMatchObject({ class: "B", use_sqlite: true });
  // The objects of B serve requests through the binding.
  expect(await count(url, "B")).toBe(1);
});

test("a version must list each namespace that the Worker hosts", async () => {
  // B is left out of a map that isn't empty.
  await expectReconciliationFailure(
    createVersion(name, {
      ...modules(code("A", "B")),
      exports: { A: live },
      bindings: [doBinding("A"), doBinding("B")],
    }),
    "B",
    "provisioned_class_missing_from_config",
  );
});

test("a renamed tombstone moves the namespace and its objects to the new class", async () => {
  const before = await settledNamespaces([name], (f) =>
    expect(f[`${name}:B`]).toBeDefined(),
  );
  const version = await createVersion(name, {
    ...modules(code("A", "C")),
    exports: {
      A: live,
      B: { type: "durable-object", state: "renamed", renamed_to: "C" },
      C: live,
    },
    bindings: [doBinding("A"), doBinding("C")],
  });
  expect(version.exports_reconciliation?.renamed).toEqual([
    { from: "B", to: "C" },
  ]);
  const after = await settledNamespaces([name], (f) => {
    expect(f[`${name}:B`]).toBeUndefined();
    expect(f[`${name}:C`]).toBeDefined();
  });
  expect(after[`${name}:C`]!.id).toBe(before[`${name}:B`]!.id);
  // The object kept its storage: its count carries on from B's.
  expect(await count(url, "C", 1)).toBe(2);
});

test("a later version can leave out the renamed tombstone", async () => {
  const version = await createVersion(name, {
    ...modules(code("A", "C")),
    exports: { A: live, C: live },
    bindings: [doBinding("A"), doBinding("C")],
  });
  expect(Object.keys(version.exports!)).toEqual(["A", "C"]);
});

test("a deleted tombstone deletes the namespace", async () => {
  const version = await createVersion(name, {
    ...modules(code("A")),
    exports: { A: live, C: { type: "durable-object", state: "deleted" } },
    bindings: [doBinding("A")],
  });
  expect(version.exports_reconciliation?.deleted).toEqual(["C"]);
  await settledNamespaces([name], (f) =>
    expect(Object.keys(f)).toEqual([`${name}:A`]),
  );
  // The version keeps the tombstone when it is read.
  expect((await latestVersion(name)).exports).toEqual({
    A: live,
    C: { type: "durable-object", state: "deleted" },
  });
});

test("an empty exports map is read as no map, and keeps the namespaces", async () => {
  const version = await createVersion(name, {
    ...modules(code("A")),
    exports: {},
    bindings: [doBinding("A")],
  });
  expect(version.exports).toBeUndefined();
  expect(Object.keys(await namespaces(name))).toEqual([`${name}:A`]);
});
