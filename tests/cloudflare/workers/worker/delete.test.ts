import { test, expect, afterAll } from "vitest";
import { CloudflarePreconditionError } from "../../../../blueprints/cloudflare/transport.ts";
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
  namespaces,
  okCode,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

afterAll(removeWorkers);

test("a Worker that another Worker binds can be deleted only with force", async () => {
  const target = workerName("delete-target");
  const binder = workerName("delete-binder");
  await createWorker(target);
  await createVersion(target, modules(okCode));
  const { id: binderId } = await createWorker(binder);
  await createVersion(binder, {
    ...modules(okCode),
    bindings: [{ type: "service", name: "TARGET", service: target }],
  });
  const read = () =>
    workers.getWorker({ account_id: accountId, worker_id: target });
  expect((await read()).references.workers).toEqual([
    { id: binderId, name: binder },
  ]);

  expectError(
    await failure(
      workers.deleteWorker({ account_id: accountId, worker_id: target }),
    ),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10142",
      status: 400,
      message:
        "Cannot delete service '{name}' because it is still referenced by service bindings in Workers '{workers}'. Please remove bindings pointing to it and try again.",
    },
  );
  expect((await read()).name).toBe(target);

  await workers.deleteWorker({
    account_id: accountId,
    worker_id: target,
    force: true,
  });
  await expect(read()).rejects.toMatchObject({ status: 404 });
});

test("a Worker whose Durable Object namespace another Worker binds can be deleted only with force", async () => {
  const host = workerName("delete-do-host");
  const binder = workerName("delete-do-binder");
  await createWorker(host);
  await createVersion(host, {
    ...modules(code("A")),
    exports: { A: live },
  });
  await createWorker(binder);
  await createVersion(binder, {
    ...modules(okCode),
    bindings: [{ ...doBinding("A"), script_name: host }],
  });
  const read = () =>
    workers.getWorker({ account_id: accountId, worker_id: host });

  expectError(
    await failure(
      workers.deleteWorker({ account_id: accountId, worker_id: host }),
    ),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "10064",
      status: 403,
      message: "script still in use by a shared durable object namespace",
    },
  );
  expect((await read()).name).toBe(host);
  expect(Object.keys(await namespaces(host))).toEqual([`${host}:A`]);

  await workers.deleteWorker({
    account_id: accountId,
    worker_id: host,
    force: true,
  });
  await expect(read()).rejects.toMatchObject({ status: 404 });
});

test("deleting a Worker deletes the Durable Object namespaces that it hosts", async () => {
  const name = workerName("delete-do");
  await createWorker(name);
  await createVersion(name, {
    ...modules(code("A")),
    bindings: [doBinding("A")],
    exports: { A: live },
  });
  expect(Object.keys(await namespaces(name))).toEqual([`${name}:A`]);
  await workers.deleteWorker({ account_id: accountId, worker_id: name });
  expect(await namespaces(name)).toEqual({});
});
