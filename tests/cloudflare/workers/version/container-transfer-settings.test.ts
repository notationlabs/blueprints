import { test, expect, beforeAll, afterAll } from "vitest";
import {
  accountId,
  code,
  createVersion,
  createWorker,
  doBinding,
  latestVersion,
  live,
  modules,
  removeWorkers,
  settledNamespaces,
  workerName,
  workers,
} from "../helpers.ts";
import {
  createApplication,
  deleteTestImage,
  getApplication,
  pushTestImage,
  removeCreated,
  type TestImage,
} from "../../containers/application/helpers.ts";

let image: TestImage | undefined;

// After hooks run last-registered first: the application goes, then the
// Workers, then the image.
afterAll(async () => {
  if (image) await deleteTestImage(image);
});
afterAll(removeWorkers);
afterAll(removeCreated);

beforeAll(async () => {
  image = await pushTestImage("ctr-move");
});

const containers = [{ class_name: "K" }];

test("the legacy settings PATCH with only exports commits a container class's move, and the version it makes leaves out the source's containers", async () => {
  const source = workerName("ctr-from");
  const target = workerName("ctr-to");
  await createWorker(source);
  await createWorker(target);
  await createVersion(source, {
    ...modules(code("K")),
    exports: { K: live },
    containers,
    bindings: [doBinding("K")],
  });
  const before = (
    await settledNamespaces([source], (f) =>
      expect(f[`${source}:K`]?.use_containers).toBe(true),
    )
  )[`${source}:K`]!;
  // A minimal application that runs no instance, bound to K's namespace.
  const app = await createApplication("ctr-move", image!.image, {
    durable_objects: { namespace_id: before.id },
  });

  await createVersion(target, {
    ...modules(code("K")),
    exports: {
      K: {
        type: "durable-object",
        storage: "sqlite",
        state: "expecting-transfer",
        transfer_from: source,
      },
    },
    containers,
  });
  const last = await latestVersion(source);
  expect(last.containers).toEqual(containers);

  // As Notation commits the move: the settings part has only `exports`.
  const patched = (await workers.editScriptSettings({
    account_id: accountId,
    script_name: source,
    settings: {
      exports: {
        K: {
          type: "durable-object",
          state: "transferred",
          transferred_to: target,
        },
      },
    },
  })) as { exports_reconciliation?: { transferred: unknown[] } };
  expect(patched.exports_reconciliation?.transferred).toEqual([
    { class: "K", to: target, phase: "committed" },
  ]);
  const made = await latestVersion(source);
  expect(made.id).not.toBe(last.id);
  expect(made).not.toHaveProperty("containers");

  const moved = (
    await settledNamespaces([source, target], (f) => {
      expect(f[`${source}:K`]).toBeUndefined();
      expect(f[`${target}:K`]).toBeDefined();
    })
  )[`${target}:K`]!;
  expect(moved.id).toBe(before.id);
  expect(moved.use_containers).toBe(true);

  // The target takes the class live, and the application stays bound to the
  // namespace.
  await createVersion(target, {
    ...modules(code("K")),
    exports: { K: live },
    containers,
    bindings: [doBinding("K")],
  });
  expect((await getApplication(app.id)).durable_objects).toEqual({
    namespace_id: before.id,
  });
});
