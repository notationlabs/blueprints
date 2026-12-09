import { afterAll, beforeAll, expect, test } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
  CloudflarePreconditionError,
} from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  failure,
  keyName,
  kv,
  listedKey,
  makeNamespace,
  removeNamespaces,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-bulk");
});
afterAll(removeNamespaces);

const ns = () => ({ account_id: accountId, namespace_id });
const at = (key_name: string) => ({ ...ns(), key_name });
const now = () => Math.floor(Date.now() / 1000);

test("a bulk PUT answers successful_key_count and empty unsuccessful_keys, and its values, sent as base64, read back as the same bytes with their metadata and expiration", async () => {
  const binary = keyName("binary");
  const plain = keyName("plain");
  // Bytes that aren't UTF-8, which only base64 can carry in JSON.
  const value = new Uint8Array([0, 255, 1, 128, 192]);
  const before = now();
  const answer = await call(
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk",
    {
      path: ns(),
      body: [
        {
          key: binary,
          value,
          base64: true,
          metadata: { m: 1 },
          expiration_ttl: 3600,
        },
        { key: plain, value: bytes("text"), base64: true },
      ],
    },
  );
  expect(answer).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: { successful_key_count: 2, unsuccessful_keys: [] },
  });
  const got = await kv.getValue(at(binary));
  expect(got.body).toEqual(value);
  expect(got.expiration).toBeGreaterThanOrEqual(before + 3600);
  expect(await kv.getMetadata(at(binary))).toEqual({ m: 1 });
  expect(await kv.getValue(at(plain))).toEqual({ body: bytes("text") });
});

test("a bulk PUT with an entry whose expiration_ttl is refused answers 400 10034 with that key in unsuccessful_keys, and writes the other entries", async () => {
  const refused = keyName("refused");
  const written = keyName("written");
  const error = await failure(
    kv.putValues({
      ...ns(),
      body: [
        { key: refused, value: bytes("x"), expiration_ttl: 59 },
        { key: written, value: bytes("y") },
      ],
    }),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10034",
    status: 400,
    message:
      "Invalid expiration_ttl of 59. Expiration TTL must be at least 60.",
  });
  expect(error.body).toMatchObject({
    success: false,
    result: { successful_key_count: 1, unsuccessful_keys: [refused] },
  });
  expect(await listedKey(namespace_id, refused)).toBeUndefined();
  expect(await kv.getValue(at(written))).toEqual({ body: bytes("y") });
});

test("a bulk PUT with an entry whose metadata is too long is refused with 400 10047 and writes no entry", async () => {
  const refused = keyName("bigmeta");
  const beside = keyName("beside");
  const error = await failure(
    kv.putValues({
      ...ns(),
      body: [
        { key: refused, value: bytes("x"), metadata: "m".repeat(1023) },
        { key: beside, value: bytes("y") },
      ],
    }),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10047",
    status: 400,
  });
  expect(error.body).toMatchObject({ success: false, result: null });
  expect(await listedKey(namespace_id, refused)).toBeUndefined();
  expect(await listedKey(namespace_id, beside)).toBeUndefined();
});

test("bulk/get answers each key's value as text with its metadata and expiration, and null for a key that doesn't exist", async () => {
  const full = keyName("full");
  const bare = keyName("bare");
  const missing = keyName("missing");
  await kv.putValue({
    ...at(full),
    value: bytes("hello"),
    metadata: { m: 1 },
    expiration_ttl: 3600,
  });
  await kv.putValue({ ...at(bare), value: bytes("world") });
  const { expiration } = await kv.getValue(at(full));
  const got = await kv.getValues({ ...ns(), keys: [full, bare, missing] });
  expect(got).toEqual({
    values: {
      [full]: { value: "hello", metadata: { m: 1 }, expiration },
      [bare]: { value: "world", metadata: null },
      [missing]: null,
    },
  });
});

test("bulk/get refuses the whole request with 400 10029 when a key holds bytes that aren't UTF-8, and takes the request without that key", async () => {
  const binary = keyName("binary");
  const text = keyName("text");
  await kv.putValue({ ...at(binary), value: new Uint8Array([0xff, 0xfe]) });
  await kv.putValue({ ...at(text), value: bytes("fine") });
  const error = await failure(kv.getValues({ ...ns(), keys: [text, binary] }));
  expectError(error, CloudflarePreconditionError, {
    kind: "refused",
    code: "10029",
    status: 400,
    message:
      "bulk get keys: 'At least one of the requested keys corresponds to a non-text value'",
  });
  expect(await kv.getValues({ ...ns(), keys: [text] })).toEqual({
    values: { [text]: { value: "fine", metadata: null } },
  });
});

test("bulk/get of no keys or of 101 keys is refused with 400 10029", async () => {
  const entry = { kind: "invalid input", code: "10029", status: 400 };
  expectError(
    await failure(kv.getValues({ ...ns(), keys: [] })),
    CloudflareInvalidInputError,
    {
      ...entry,
      message: "bulk get keys: 'You must request a minimum of 1 key'",
    },
  );
  const keys = Array.from({ length: 101 }, (_, i) => `k${i}`);
  expectError(
    await failure(kv.getValues({ ...ns(), keys })),
    CloudflareInvalidInputError,
    {
      ...entry,
      message: "bulk get keys: 'You can request a maximum of 100 keys'",
    },
  );
  // 100 keys that don't exist are taken.
  const got = await kv.getValues({ ...ns(), keys: keys.slice(0, 100) });
  expect(Object.keys(got.values)).toHaveLength(100);
});

test("bulk/delete deletes the keys and counts a key that doesn't exist as successful, with empty unsuccessful_keys", async () => {
  const one = keyName("one");
  const two = keyName("two");
  const missing = keyName("missing");
  await kv.putValues({
    ...ns(),
    body: [
      { key: one, value: bytes("1") },
      { key: two, value: bytes("2") },
    ],
  });
  const answer = await call(
    "POST /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/bulk/delete",
    { path: ns(), body: [one, two, missing] },
  );
  expect(answer).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: { successful_key_count: 3, unsuccessful_keys: [] },
  });
  expect(await listedKey(namespace_id, one)).toBeUndefined();
  expect(await listedKey(namespace_id, two)).toBeUndefined();
});

test("a bulk PUT entry without a value is taken and stores an empty value", async () => {
  const key = keyName("novalue");
  expect(await kv.putValues({ ...ns(), body: [{ key }] })).toEqual({
    successful_key_count: 1,
    unsuccessful_keys: [],
  });
  expect(await kv.getValue(at(key))).toEqual({ body: new Uint8Array() });
});
