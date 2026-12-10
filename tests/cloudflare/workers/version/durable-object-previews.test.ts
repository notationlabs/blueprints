import { test, expect, afterAll, vi } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  code,
  COMPATIBILITY_DATE,
  createVersion,
  createWorker,
  doBinding,
  live,
  modules,
  removeWorkers,
  workerName,
  workers,
} from "../helpers.ts";

// Which Durable Object namespaces the account's namespace list returns for a
// Worker, and how a namespace of a Worker preview is told apart from the
// Worker's own. Deleting the Worker deletes its previews.

afterAll(removeWorkers);

// Every namespace that the list returns for the Worker, with every property
// that the answer gives it.
async function listed(script: string) {
  const found: Record<string, unknown>[] = [];
  for (let page = 1; ; page++) {
    const { result } = await workers.listDurableObjectNamespaces({
      account_id: accountId,
      page,
      per_page: 1000,
    });
    if (result.length === 0) break;
    found.push(
      ...(result as Record<string, unknown>[]).filter(
        (n) => n.script === script,
      ),
    );
  }
  return found;
}

// The list, read again until `check` passes. The list can show a change a few
// seconds after the call that made it.
const settled = (
  script: string,
  check: (found: Record<string, unknown>[]) => void,
) =>
  vi.waitFor(
    async () => {
      const found = await listed(script);
      check(found);
      return found;
    },
    { timeout: 60_000, interval: 2_000 },
  );

test("a version that isn't deployed creates no namespace for a class that its exports add", async () => {
  const name = workerName("do-undeployed");
  await createWorker(name);
  await createVersion(name, {
    ...modules(code("X")),
    exports: { X: live },
    bindings: [doBinding("X")],
  });
  await settled(name, (found) => expect(found).toHaveLength(1));
  await createVersion(
    name,
    { ...modules(code("X", "Y")), exports: { X: live, Y: live } },
    { deploy: false },
  );
  // Long enough for the list to show a namespace that a deployed version
  // made, which takes a few seconds.
  await new Promise((resolve) => setTimeout(resolve, 15_000));
  const found = await listed(name);
  expect(found.map((n) => n.class)).toEqual(["X"]);
  expect(found[0]).not.toHaveProperty("preview");
});

test("a preview deployment creates namespaces of its own, which the list returns with the Worker's script and class and a `preview`", async () => {
  const name = workerName("do-preview");
  await createWorker(name, {
    subdomain: { enabled: true, previews_enabled: true },
  });
  await createVersion(name, {
    ...modules(code("X")),
    exports: { X: live },
    bindings: [doBinding("X")],
  });
  const [own] = await settled(name, (found) => expect(found).toHaveLength(1));

  const { result: preview } = await call<{
    result: { id: string; slug: string; name: string };
  }>("POST /accounts/{account_id}/workers/workers/{worker_id}/previews", {
    path: { account_id: accountId, worker_id: name },
    body: { name: "bp-preview" },
  });
  expect(preview.slug).toBe("bp-preview");
  const { result: deployment } = await call<{
    result: { env: Record<string, { namespace_id: string }> };
  }>(
    "POST /accounts/{account_id}/workers/workers/{worker_id}/previews/{preview_id}/deployments",
    {
      path: { account_id: accountId, worker_id: name, preview_id: preview.id },
      body: {
        compatibility_date: COMPATIBILITY_DATE,
        ...modules(code("X", "Z")),
        exports: { X: live, Z: live },
        bindings: [doBinding("X"), doBinding("Z")],
      },
    },
  );

  const found = await settled(name, (f) => expect(f).toHaveLength(3));
  const marker = { id: preview.id, slug: preview.slug, name: preview.name };
  // The Worker's own namespace has no `preview`.
  expect(found).toContainEqual(own);
  expect(own).not.toHaveProperty("preview");
  expect(own!.name).toBe(`${name}_X`);
  // The preview's X is another namespace, with the same script and class.
  for (const className of ["X", "Z"]) {
    expect(found).toContainEqual({
      id: deployment.env[className]!.namespace_id,
      name: `${name}_${preview.slug}_${className}`,
      script: name,
      class: className,
      use_sqlite: true,
      preview: marker,
    });
  }
  expect(deployment.env.X!.namespace_id).not.toBe(own!.id);

  // Deleting the preview deletes its namespaces from the list.
  await call(
    "DELETE /accounts/{account_id}/workers/workers/{worker_id}/previews/{preview_id}",
    {
      path: { account_id: accountId, worker_id: name, preview_id: preview.id },
    },
  );
  const after = await settled(name, (f) => expect(f).toHaveLength(1));
  expect(after).toEqual([own]);
});
