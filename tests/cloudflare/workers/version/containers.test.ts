import { test, expect, afterAll } from "vitest";
import {
  code,
  createVersion,
  createWorker,
  doBinding,
  expectReconciliationFailure,
  live,
  modules,
  namespaces,
  settledNamespaces,
  removeWorkers,
  workerName,
} from "../helpers.ts";

// A container application runs containers for a Durable Object namespace
// only when the namespace is container-enabled, which the namespace list
// shows as `use_containers`. A version's `containers` enables the namespace
// of each class that it names.

afterAll(removeWorkers);

const containers = (...classes: string[]) =>
  classes.map((className) => ({ class_name: className }));

test("a deployed version enables the namespaces of the classes in its containers", async () => {
  const name = workerName("containers");
  await createWorker(name);
  const version = await createVersion(name, {
    ...modules(code("K", "L")),
    exports: { K: live, L: live },
    containers: containers("K"),
    bindings: [doBinding("K"), doBinding("L")],
  });
  expect(version.containers).toEqual(containers("K"));
  let found = await settledNamespaces([name], (f) =>
    expect(f[`${name}:K`]?.use_containers).toBe(true),
  );
  expect(found[`${name}:K`]!.use_containers).toBe(true);
  expect(found[`${name}:L`]!.use_containers).toBeUndefined();

  // A later version enables the namespace of a class that has one already.
  await createVersion(name, {
    ...modules(code("K", "L")),
    exports: { K: live, L: live },
    containers: containers("K", "L"),
    bindings: [doBinding("K"), doBinding("L")],
  });
  found = await settledNamespaces([name], (f) =>
    expect(f[`${name}:L`]?.use_containers).toBe(true),
  );

  // A version that leaves a class out of `containers` doesn't disable its
  // namespace.
  const without = await createVersion(name, {
    ...modules(code("K", "L")),
    exports: { K: live, L: live },
    containers: containers("L"),
    bindings: [doBinding("K"), doBinding("L")],
  });
  expect(without.containers).toEqual(containers("L"));
  found = await namespaces(name);
  expect(found[`${name}:K`]!.use_containers).toBe(true);
});

test("an export can name its container in place of the container naming the class", async () => {
  const name = workerName("container-name");
  await createWorker(name);
  const version = await createVersion(name, {
    ...modules(code("M")),
    exports: { M: { ...live, container: "box" } },
    containers: [{ name: "box" }],
    bindings: [doBinding("M")],
  });
  expect(version.exports).toEqual({ M: { ...live, container: "box" } });
  expect(version.containers).toEqual([{ name: "box" }]);
  await settledNamespaces([name], (f) =>
    expect(f[`${name}:M`]?.use_containers).toBe(true),
  );
});

test("a container class moves only to a Worker that declares the container, and the source drops it from containers", async () => {
  const source = workerName("container-from");
  const target = workerName("container-to");
  await createWorker(source);
  await createWorker(target);
  await createVersion(source, {
    ...modules(code("K")),
    exports: { K: live },
    containers: containers("K"),
    bindings: [doBinding("K")],
  });
  const before = (
    await settledNamespaces([source], (f) =>
      expect(f[`${source}:K`]).toBeDefined(),
    )
  )[`${source}:K`]!;
  const expecting = {
    type: "durable-object",
    storage: "sqlite",
    state: "expecting-transfer",
    transfer_from: source,
  };

  await expectReconciliationFailure(
    createVersion(target, {
      ...modules(code("K")),
      exports: { K: expecting },
    }),
    "K",
    "transfer_container_parity_mismatch",
  );
  await createVersion(target, {
    ...modules(code("K")),
    exports: { K: expecting },
    containers: containers("K"),
  });

  const tombstone = {
    type: "durable-object",
    state: "transferred",
    transferred_to: target,
  };
  // The class is no longer a live export of the source, so it can't stay in
  // the source's containers.
  await expectReconciliationFailure(
    createVersion(source, {
      ...modules(code("K")),
      exports: { K: tombstone },
      containers: containers("K"),
    }),
    "K",
    "container_class_not_durable_object",
  );
  await createVersion(source, {
    ...modules(code("K")),
    exports: { K: tombstone },
  });

  await createVersion(target, {
    ...modules(code("K")),
    exports: { K: live },
    containers: containers("K"),
    bindings: [doBinding("K")],
  });
  const moved = (
    await settledNamespaces([source, target], (f) =>
      expect(f[`${target}:K`]).toBeDefined(),
    )
  )[`${target}:K`]!;
  expect(moved.id).toBe(before.id);
  expect(moved.use_containers).toBe(true);
});
