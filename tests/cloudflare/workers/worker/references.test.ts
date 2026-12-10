import { test, expect, afterAll } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  code,
  createVersion,
  createWorker,
  doBinding,
  expectError,
  failure,
  live,
  modules,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

const references = (name: string) =>
  workers.getScriptReferences({ account_id: accountId, script_name: name });

test("references.durable_objects lists the Worker itself when it binds its own class", async () => {
  const host = workerName("refs-self");
  const binder = workerName("refs-self-binder");
  const { id: hostId } = await createWorker(host);
  await createVersion(host, {
    ...modules(code("A")),
    exports: { A: live },
    bindings: [doBinding("A")],
  });
  const { id: binderId } = await createWorker(binder);
  await createVersion(binder, {
    ...modules(okCode),
    bindings: [{ ...doBinding("A"), script_name: host }],
  });

  const { durable_objects } = (
    await workers.getWorker({ account_id: accountId, worker_id: host })
  ).references;
  expect(durable_objects).toHaveLength(2);
  expect(durable_objects).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ worker_id: hostId, worker_name: host }),
      expect.objectContaining({ worker_id: binderId, worker_name: binder }),
    ]),
  );
  const namespaceIds = new Set(durable_objects.map((d) => d.namespace_id));
  expect(namespaceIds.size).toBe(1);

  const legacy = (await references(host)).durable_objects;
  expect(legacy).toHaveLength(2);
  expect(legacy).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ name: "A", service: host }),
      expect.objectContaining({ name: "A", service: binder }),
    ]),
  );
});

test("references.durable_objects is empty when no Worker binds the classes", async () => {
  const host = workerName("refs-unbound");
  await createWorker(host);
  // The class is declared in exports, which makes its namespace, and no
  // version binds it.
  await createVersion(host, { ...modules(code("A")), exports: { A: live } });
  expect(
    (await workers.getWorker({ account_id: accountId, worker_id: host }))
      .references.durable_objects,
  ).toEqual([]);
  expect(await references(host)).not.toHaveProperty("durable_objects");
});

test("getScriptReferences lists the service bindings to and from the Worker", async () => {
  const target = workerName("refs-svc-target");
  const binder = workerName("refs-svc-binder");
  await createWorker(target);
  await createVersion(target, modules(okCode));
  await createWorker(binder);
  await createVersion(binder, {
    ...modules(okCode),
    bindings: [{ type: "service", name: "TARGET", service: target }],
  });
  const binding = (service: string) => ({
    name: "TARGET",
    service,
    environment: "production",
  });
  expect((await references(target)).services).toEqual({
    incoming: [binding(binder)],
    outgoing: [],
  });
  expect((await references(binder)).services).toEqual({
    incoming: [],
    outgoing: [binding(target)],
  });
});

test("getScriptReferences of a Worker without a version lists nothing", async () => {
  const name = workerName("refs-empty");
  await createWorker(name);
  expect(await references(name)).toEqual({
    services: { incoming: [], outgoing: [] },
    domains: [],
  });
});

test("getScriptReferences of a Worker that doesn't exist is not found", async () => {
  // The name is never created.
  expectError(
    await failure(references(workerName("refs-missing"))),
    CloudflareNotFoundError,
    {
      kind: "not found",
      code: "10007",
      status: 404,
      message: "This Worker does not exist on your account.",
    },
  );
});
