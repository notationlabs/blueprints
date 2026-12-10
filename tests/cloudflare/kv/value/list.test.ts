import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  failure,
  kv,
  makeNamespace,
  removeNamespaces,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-list");
});
afterAll(removeNamespaces);

test("the key list pages by cursor with limit, filters by prefix, and answers result_info count and an empty cursor on the last page", async () => {
  const names = Array.from(
    { length: 12 },
    (_, i) => `p-${String(i).padStart(2, "0")}`,
  );
  await kv.putValues({
    account_id: accountId,
    namespace_id,
    body: [
      ...names.map((key) => ({ key, value: bytes("x") })),
      { key: "q-other", value: bytes("x") },
    ],
  });
  const ns = { account_id: accountId, namespace_id };
  const first = await kv.listKeys({ ...ns, prefix: "p-", limit: 10 });
  expect(first.result.map((key) => key.name)).toEqual(names.slice(0, 10));
  expect(first.result_info.count).toBe(10);
  expect(first.result_info.cursor).not.toBe("");
  const second = await kv.listKeys({
    ...ns,
    prefix: "p-",
    limit: 10,
    cursor: first.result_info.cursor,
  });
  expect(second.result.map((key) => key.name)).toEqual(names.slice(10));
  expect(second.result_info).toEqual({ count: 2, cursor: "" });
  const all = await kv.listKeys(ns);
  expect(all.result.map((key) => key.name)).toEqual([...names, "q-other"]);
  expect(all.result_info).toEqual({ count: 13, cursor: "" });
});

test("a limit below 10 or above 1000 is refused with 400 10028", async () => {
  const ns = { account_id: accountId, namespace_id };
  const entry = { kind: "invalid input", code: "10028", status: 400 };
  expectError(
    await failure(kv.listKeys({ ...ns, limit: 9 })),
    CloudflareInvalidInputError,
    { ...entry, message: "limit argument must be at least 10" },
  );
  expectError(
    await failure(kv.listKeys({ ...ns, limit: 1001 })),
    CloudflareInvalidInputError,
    { ...entry, message: "limit argument must be no greater than 1000" },
  );
});
