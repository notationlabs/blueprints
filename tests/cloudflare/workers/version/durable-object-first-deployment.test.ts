import { test, expect, afterAll } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  code,
  count,
  createVersion,
  createWorker,
  deploy,
  doBinding,
  expectError,
  failure,
  live,
  modules,
  namespaces,
  settledNamespaces,
  removeWorkers,
  workerName,
} from "../helpers.ts";

// Cloudflare's infrastructure-as-code page says that a version can't bind a
// Durable Object before the Worker has a deployment, because migrations are
// applied by deployments. Each test starts from a Worker made with the
// Workers API, which has no versions.

afterAll(removeWorkers);

const binding = [doBinding("A")];

test("a version that isn't deployed can't bind a class that its exports declare", async () => {
  const name = workerName("first-exports");
  await createWorker(name);
  expectError(
    await failure(
      createVersion(
        name,
        { ...modules(code("A")), exports: { A: live }, bindings: binding },
        { deploy: false },
      ),
    ),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "100406",
      status: 403,
      message:
        "Durable Object binding 'A' references class 'A', which is declared in `exports` but not yet provisioned. Declarative `exports` are reconciled when the version is deployed, so the namespace must exist before a binding can reference it. Deploy this version to provision the class, or remove the binding and access the Durable Object via `ctx.exports.A` until then.",
    },
  );
});

test("a version that isn't deployed can't bind a class that its migrations create", async () => {
  const name = workerName("first-migrations");
  await createWorker(name);
  expectError(
    await failure(
      createVersion(
        name,
        {
          ...modules(code("A")),
          migrations: { new_tag: "v1", new_sqlite_classes: ["A"] },
          bindings: binding,
        },
        { deploy: false },
      ),
    ),
    CloudflarePreconditionError,
    {
      kind: "refused",
      code: "100123",
      status: 403,
      message:
        "Durable Object binding 'A' depends on class 'A' that is created by a migration included in this version. Migrations are not applied until the version is deployed, and the migration must be applied before it can be referenced by bindings. Please apply the migration before adding the binding.",
    },
  );
});

test("the first version of a Worker can declare and bind a class when it is created with deploy=true", async () => {
  const name = workerName("first-deploy");
  const worker = await createWorker(name, { subdomain: { enabled: true } });
  const version = await createVersion(name, {
    ...modules(code("A")),
    exports: { A: live },
    bindings: binding,
  });
  expect(version.exports_reconciliation?.created).toEqual(["A"]);
  const namespace = (
    await settledNamespaces([name], (f) => expect(f[`${name}:A`]).toBeDefined())
  )[`${name}:A`]!;
  expect(version.bindings).toEqual([
    { ...doBinding("A"), namespace_id: namespace.id },
  ]);
  expect(await count(worker.subdomain.url!, "A")).toBe(1);
});

test("with deploy=true, the first version can bind a class that a tagged migration creates", async () => {
  const name = workerName("first-tagged");
  await createWorker(name);
  const version = await createVersion(name, {
    ...modules(code("A")),
    migrations: { new_tag: "v1", new_sqlite_classes: ["A"] },
    bindings: binding,
  });
  expect(version.migration_tag).toBe("v1");
  await settledNamespaces([name], (f) => expect(f[`${name}:A`]).toBeDefined());
});

test("with deploy=true, a migration without a tag is refused as if the namespace's name were taken", async () => {
  const name = workerName("first-untagged");
  await createWorker(name);
  for (const bindings of [binding, []]) {
    expectError(
      await failure(
        createVersion(name, {
          ...modules(code("A")),
          migrations: { new_sqlite_classes: ["A"] },
          bindings,
        }),
      ),
      CloudflareInvalidInputError,
      {
        kind: "invalid input",
        code: "10065",
        status: 400,
        message: `Durable Object namespace name '${name}_A' already in use. Please use a different name and try again.`,
      },
    );
  }
  expect(await namespaces(name)).toEqual({});
});

test("a version without the binding, deployed through /scripts deployments, lets a later version that isn't deployed bind the class", async () => {
  const name = workerName("first-later");
  await createWorker(name);
  const first = await createVersion(
    name,
    { ...modules(code("A")), exports: { A: live } },
    { deploy: false },
  );
  // A version that isn't deployed doesn't create the namespace.
  expect(await namespaces(name)).toEqual({});
  await deploy(name, first.id);
  const namespace = (
    await settledNamespaces([name], (f) => expect(f[`${name}:A`]).toBeDefined())
  )[`${name}:A`]!;
  const second = await createVersion(
    name,
    { ...modules(code("A")), exports: { A: live }, bindings: binding },
    { deploy: false },
  );
  expect(second.bindings).toEqual([
    { ...doBinding("A"), namespace_id: namespace.id },
  ]);
});
