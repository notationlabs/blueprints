import { afterAll, beforeAll, expect, test } from "vitest";
import {
  accountId,
  bytes,
  keyName,
  kv,
  listedKey,
  makeNamespace,
  removeNamespaces,
  settle,
  until,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-bulk-replace");
});
afterAll(removeNamespaces);

const ns = () => ({ account_id: accountId, namespace_id });
const at = (key_name: string) => ({ ...ns(), key_name });

const text = (body: Uint8Array) => new TextDecoder().decode(body);

// Cloudflare caches a GET's answer for 60 seconds, and the tests allow a
// little more.
const LAG = 75_000;

test("a bulk PUT of an existing key replaces its value and removes the metadata and expiration that it leaves out; GET and GET metadata show the old state for up to a minute, and the key list shows the new state at once", async () => {
  const key = keyName("replace");
  await kv.putValue({
    ...at(key),
    value: bytes("old"),
    metadata: { a: 1 },
    expiration_ttl: 3600,
  });
  // Reads that cache the old state.
  const old = await kv.getValue(at(key));
  expect(text(old.body)).toBe("old");
  expect(old.expiration).toBeDefined();
  expect(await kv.getMetadata(at(key))).toEqual({ a: 1 });

  expect(
    await kv.putValues({ ...ns(), body: [{ key, value: bytes("new") }] }),
  ).toEqual({ successful_key_count: 1, unsuccessful_keys: [] });
  const written = Date.now();
  expect(await listedKey(namespace_id, key)).toEqual({ name: key });
  expect(await kv.getValue(at(key))).toEqual(old);
  expect(await kv.getMetadata(at(key))).toEqual({ a: 1 });

  const value = await until(
    () => kv.getValue(at(key)),
    (got) => text(got.body) === "new",
  );
  console.log(
    `GET showed the new value ${Date.now() - written} ms after the bulk PUT`,
  );
  expect(value.ms).toBeLessThan(LAG);
  expect(value.result).toEqual({ body: bytes("new") });
  const metadata = await until(
    () => kv.getMetadata(at(key)),
    (got) => got === null,
  );
  console.log(
    `GET metadata showed null ${Date.now() - written} ms after the bulk PUT`,
  );
  expect(Date.now() - written).toBeLessThan(LAG);
  expect(metadata.result).toBeNull();
}, 300_000);

test("after a GET of a key that doesn't exist, GET answers 404 for up to a minute after a bulk PUT writes the key", async () => {
  const key = keyName("late");
  const before = await settle(kv.getValue(at(key)));
  expect(!before.ok && before.error.code).toBe("10009");
  await kv.putValues({ ...ns(), body: [{ key, value: bytes("now") }] });
  const written = Date.now();
  expect(await listedKey(namespace_id, key)).toEqual({ name: key });
  const stale = await settle(kv.getValue(at(key)));
  expect(!stale.ok && stale.error.code).toBe("10009");
  const read = await until(
    () => settle(kv.getValue(at(key))),
    (got) => got.ok,
  );
  console.log(
    `GET read the new key ${Date.now() - written} ms after the bulk PUT`,
  );
  expect(read.ms).toBeLessThan(LAG);
  expect(read.result.ok && text(read.result.body.body)).toBe("now");
}, 300_000);

test("after a bulk delete of a key, GET still reads the value for up to a minute, the key list drops it at once, and a PUT of the key succeeds at once", async () => {
  const key = keyName("delete");
  await kv.putValue({ ...at(key), value: bytes("gone") });
  expect(text((await kv.getValue(at(key))).body)).toBe("gone");

  expect(await kv.deleteValues({ ...ns(), body: [key] })).toEqual({
    successful_key_count: 1,
    unsuccessful_keys: [],
  });
  const deleted = Date.now();
  expect(await listedKey(namespace_id, key)).toBeUndefined();
  expect(text((await kv.getValue(at(key))).body)).toBe("gone");
  const read = await until(
    () => settle(kv.getValue(at(key))),
    (got) => !got.ok,
  );
  console.log(
    `GET answered 404 ${Date.now() - deleted} ms after the bulk delete`,
  );
  expect(read.ms).toBeLessThan(LAG);
  expect(!read.result.ok && read.result.error.code).toBe("10009");

  await kv.putValue({ ...at(key), value: bytes("back") });
  expect(await listedKey(namespace_id, key)).toEqual({ name: key });
}, 300_000);
