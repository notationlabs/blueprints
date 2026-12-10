import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  failure,
  kv,
  makeNamespace,
  ok,
  removeNamespaces,
  settle,
  title,
} from "./helpers.ts";

const scripts: string[] = [];

afterAll(async () => {
  for (const script_name of scripts.splice(0)) {
    await settle(
      call("DELETE /accounts/{account_id}/workers/scripts/{script_name}", {
        path: { account_id: accountId, script_name },
        query: { force: true },
      }),
    );
  }
  await removeNamespaces();
});

// Uploads a minimal module Worker that binds the namespace as `KV`.
function uploadWorker(script_name: string, namespace_id: string) {
  const form = new FormData();
  const metadata = {
    main_module: "index.js",
    bindings: [{ type: "kv_namespace", name: "KV", namespace_id }],
    compatibility_date: "2025-01-01",
  };
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" }),
  );
  form.append(
    "index.js",
    new Blob(["export default { fetch() { return new Response('ok') } }"], {
      type: "application/javascript+module",
    }),
    "index.js",
  );
  return call("PUT /accounts/{account_id}/workers/scripts/{script_name}", {
    path: { account_id: accountId, script_name },
    raw: form,
  });
}

function bindings(script_name: string) {
  return call(
    "GET /accounts/{account_id}/workers/scripts/{script_name}/bindings",
    { path: { account_id: accountId, script_name } },
  );
}

test("a namespace that a deployed Worker binds can be deleted, and the Worker's binding still names its id, but uploading the Worker again with that binding is refused with 400 10041", async () => {
  const namespace = await makeNamespace("bound");
  const item = { account_id: accountId, namespace_id: namespace.id };
  const script_name = title("kvbound");
  scripts.push(script_name);
  await uploadWorker(script_name, namespace.id);
  const binding = {
    name: "KV",
    namespace_id: namespace.id,
    type: "kv_namespace",
  };
  expect((await bindings(script_name)).result).toEqual([binding]);

  expect(
    await call(
      "DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
      { path: item },
    ),
  ).toEqual(ok(null));
  expect((await failure(kv.getNamespace(item))).status).toBe(404);

  // The Worker is left with a binding to a namespace that no longer exists.
  expect((await bindings(script_name)).result).toEqual([binding]);
  const settings = await call(
    "GET /accounts/{account_id}/workers/scripts/{script_name}/settings",
    { path: { account_id: accountId, script_name } },
  );
  expect((settings.result as { bindings: unknown }).bindings).toEqual([
    binding,
  ]);

  // Uploading the Worker again with the same binding is refused.
  const again = await failure(uploadWorker(script_name, namespace.id));
  expect(again.status).toBe(400);
  expect(again.code).toBe("10041");
  expect(again.message).toBe(
    `KV namespace '${namespace.id}' not found. Verify the namespace exists in your account and that the namespace_id in your configuration is correct.`,
  );
});
