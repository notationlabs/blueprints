import { afterAll, expect, test } from "vitest";
import {
  CloudflareNotFoundError,
  call,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  expectError,
  failure,
  kv,
  listed,
  makeNamespace,
  ok,
  removeNamespaces,
} from "./helpers.ts";

afterAll(removeNamespaces);

const notFound = {
  kind: "not found",
  code: "10013",
  status: 404,
  message: "{context}namespace not found{end}",
};

test("a DELETE answers 200 with result null, and the namespace is gone from GET and the list at once", async () => {
  const namespace = await makeNamespace("del");
  const item = { account_id: accountId, namespace_id: namespace.id };
  expect(await listed(namespace.id)).toEqual(namespace);

  expect(
    await call(
      "DELETE /accounts/{account_id}/storage/kv/namespaces/{namespace_id}",
      { path: item },
    ),
  ).toEqual(ok(null));

  const error = await failure(kv.getNamespace(item));
  expectError(error, CloudflareNotFoundError, notFound);
  expect(error.message).toBe("get namespace: 'namespace not found'");
  expect(await listed(namespace.id)).toBeUndefined();
});

test("a second DELETE of a deleted namespace is refused with 404 10013 'namespace not found'", async () => {
  const namespace = await makeNamespace("del-twice");
  const item = { account_id: accountId, namespace_id: namespace.id };
  await kv.deleteNamespace(item);

  const error = await failure(kv.deleteNamespace(item));
  expectError(error, CloudflareNotFoundError, notFound);
  expect(error.message).toBe("namespace not found");
});

test("a PUT on a deleted namespace is refused with 404 10013 'namespace not found' and doesn't bring it back", async () => {
  const namespace = await makeNamespace("del-put");
  const item = { account_id: accountId, namespace_id: namespace.id };
  await kv.deleteNamespace(item);

  const error = await failure(
    kv.updateNamespace({ ...item, title: `${namespace.title}-again` }),
  );
  expectError(error, CloudflareNotFoundError, notFound);
  expect(error.message).toBe("namespace not found");
  expect((await failure(kv.getNamespace(item))).status).toBe(404);
});
