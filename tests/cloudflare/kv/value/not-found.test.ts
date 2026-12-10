import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  call,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  failure,
  keyName,
  kv,
  makeNamespace,
  removeNamespaces,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-notfound");
});
afterAll(removeNamespaces);

test("GET of a missing key is refused with 404 10009 'get: 'key not found'' and GET metadata with 404 10009 'metadata: 'key not found''", async () => {
  const at = { account_id: accountId, namespace_id, key_name: keyName("no") };
  expectError(await failure(kv.getValue(at)), CloudflareNotFoundError, {
    kind: "not found",
    code: "10009",
    status: 404,
    message: "get: 'key not found'",
  });
  expectError(await failure(kv.getMetadata(at)), CloudflareNotFoundError, {
    kind: "not found",
    code: "10009",
    status: 404,
    message: "metadata: 'key not found'",
  });
});

test("DELETE of a missing key answers 200 with result null", async () => {
  const answer = await call(
    "DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    { path: { account_id: accountId, namespace_id, key_name: keyName("no") } },
  );
  expect(answer).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: null,
  });
});

test("every value call on a namespace that doesn't exist is refused with 404 10013", async () => {
  // A namespace id that no namespace has. The calls change nothing.
  const missing = randomBytes(16).toString("hex");
  const ns = { account_id: accountId, namespace_id: missing };
  const at = { ...ns, key_name: "a" };
  const calls = {
    putValue: () => kv.putValue({ ...at, value: bytes("x") }),
    getValue: () => kv.getValue(at),
    getMetadata: () => kv.getMetadata(at),
    deleteValue: () => kv.deleteValue(at),
    listKeys: () => kv.listKeys(ns),
    putValues: () =>
      kv.putValues({ ...ns, body: [{ key: "a", value: bytes("x") }] }),
    deleteValues: () => kv.deleteValues({ ...ns, body: ["a"] }),
    getValues: () => kv.getValues({ ...ns, keys: ["a"] }),
  };
  const messages: Record<string, string> = {};
  for (const [name, send] of Object.entries(calls)) {
    const error = await failure(send());
    expectError(error, CloudflareNotFoundError, {
      kind: "not found",
      code: "10013",
      status: 404,
      message: "{context}namespace not found{end}",
    });
    messages[name] = error.message;
  }
  expect(messages).toEqual({
    putValue: "get namespace: 'namespace not found'",
    getValue: "get namespace: 'namespace not found'",
    getMetadata: "get namespace: 'namespace not found'",
    deleteValue: "get namespace: 'namespace not found'",
    listKeys: "get namespace: 'namespace not found'",
    putValues: "namespace not found",
    deleteValues: "bulk remove keys: 'namespace not found'",
    getValues: "bulk get keys: 'namespace not found'",
  });
});
