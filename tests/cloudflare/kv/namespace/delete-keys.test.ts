import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  kv,
  made,
  makeNamespace,
  removeNamespaces,
  settle,
} from "./helpers.ts";

afterAll(removeNamespaces);

// Writes `value` to `key` of the namespace. The data plane can lag a new
// namespace and answer 404 10013 "get namespace: 'namespace not found'" for a
// while, so a write that gets that answer is tried again, for up to 2 minutes.
async function putValue(namespace_id: string, key_name: string, value: string) {
  const start = Date.now();
  for (;;) {
    const written = await settle(
      call(
        "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
        {
          path: { account_id: accountId, namespace_id, key_name },
          raw: value,
          header: { "Content-Type": "text/plain" },
        },
      ),
    );
    if (written.ok) return written.body;
    const lagging =
      written.error.code === "10013" && Date.now() - start < 120_000;
    if (!lagging) throw written.error;
    console.log(
      `write to a new namespace refused after ${Date.now() - start} ms: ${written.error.message}`,
    );
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

function listKeys(namespace_id: string) {
  return call(
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/keys",
    {
      path: { account_id: accountId, namespace_id },
    },
  );
}

function getValue(namespace_id: string, key_name: string) {
  return call(
    "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    { path: { account_id: accountId, namespace_id, key_name } },
  );
}

test("a namespace with keys can be deleted without emptying it, and its keys still read for some seconds, then go: reads of its values and keys answer 404 10013 'get namespace: 'namespace not found''", async () => {
  const namespace = await makeNamespace("delkeys");
  const item = { account_id: accountId, namespace_id: namespace.id };
  await putValue(namespace.id, "a", "one");
  await putValue(namespace.id, "b", "two");
  const keys = await listKeys(namespace.id);
  expect((keys.result as { name: string }[]).map((key) => key.name)).toEqual([
    "a",
    "b",
  ]);

  await kv.deleteNamespace(item);

  // The data plane lags the delete: in the probes the value and the key list
  // were still readable for 15 to 45 seconds. Wait for both to go.
  const start = Date.now();
  const elapsed = () => Math.round((Date.now() - start) / 1000);
  let value, list;
  let first: { value: boolean; keys: boolean } | undefined;
  do {
    value = await settle(getValue(namespace.id, "a"));
    list = await settle(listKeys(namespace.id));
    console.log(`${elapsed()}s: value ${value.ok}, keys ${list.ok}`);
    first ??= { value: value.ok, keys: list.ok };
    if (!value.ok && !list.ok) break;
    await new Promise((resolve) => setTimeout(resolve, 5000));
  } while (Date.now() - start < 300_000);

  // The reads just after the delete still found the value and the keys.
  expect(first).toEqual({ value: true, keys: true });
  for (const read of [value, list]) {
    expect(read.ok).toBe(false);
    if (read.ok) continue;
    expect(read.error.status).toBe(404);
    expect(read.error.code).toBe("10013");
    expect(read.error.message).toBe("get namespace: 'namespace not found'");
  }
}, 450_000);

test("after a namespace is deleted, a new one can take its title and starts empty", async () => {
  const namespace = await makeNamespace("delkeys-reuse");
  await putValue(namespace.id, "a", "one");
  await kv.deleteNamespace({
    account_id: accountId,
    namespace_id: namespace.id,
  });

  const again = await kv.createNamespace({
    account_id: accountId,
    title: namespace.title,
  });
  made.push(again.id);
  expect(again.id).not.toBe(namespace.id);
  expect(again.title).toBe(namespace.title);
  expect(await listKeys(again.id)).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: [],
    result_info: { count: 0, cursor: "" },
  });
  const read = await settle(getValue(again.id, "a"));
  expect(read.ok).toBe(false);
  if (!read.ok) {
    expect(read.error.status).toBe(404);
    expect(read.error.code).toBe("10009");
    expect(read.error.message).toBe("get: 'key not found'");
  }
}, 200_000);
