import { test, expect, afterAll, vi } from "vitest";
import {
  call,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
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

// The Pages projects that a test creates, deleted before the Workers.
const projects: string[] = [];

afterAll(async () => {
  for (const name of projects) {
    if (!name.startsWith("bp-")) continue;
    await call("DELETE /accounts/{account_id}/pages/projects/{project_name}", {
      path: { account_id: accountId, project_name: name },
    }).catch(() => {});
  }
  await removeWorkers();
});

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

test("services.pages_function is true once a Pages project's deployment binds the Worker, and is left out before", async () => {
  const name = workerName("refs-pages");
  await createWorker(name);
  await createVersion(name, modules(okCode));
  // A Pages project of the same `bp-` name, whose production config binds
  // the Worker.
  projects.push(name);
  await call("POST /accounts/{account_id}/pages/projects", {
    path: { account_id: accountId },
    body: {
      name,
      production_branch: "main",
      deployment_configs: {
        production: { services: { SVC: { service: name } } },
        preview: {},
      },
    },
  });
  // The binding in the project's config alone isn't a reference.
  expect((await references(name)).services).not.toHaveProperty(
    "pages_function",
  );

  // A deployment with a Pages Function, uploaded as `_worker.js`, with no
  // assets.
  await call(
    "POST /accounts/{account_id}/pages/projects/{project_name}/deployments",
    {
      path: { account_id: accountId, project_name: name },
      part: {
        manifest: "{}",
        branch: "main",
        "_worker.js": new File(
          [
            "export default { fetch(request, env) { return env.SVC.fetch(request) } }",
          ],
          "_worker.js",
          { type: "application/javascript+module" },
        ),
      },
    },
  );
  const services = await vi.waitFor(
    async () => {
      const { services } = await references(name);
      expect(services.pages_function).toBe(true);
      return services;
    },
    { timeout: 120_000, interval: 3_000 },
  );
  // The Pages project isn't listed as an incoming service binding.
  expect(services.incoming).toEqual([]);
});
