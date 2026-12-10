import { afterAll, beforeAll, expect, test } from "vitest";
import {
  call,
  CloudflareInvalidInputError,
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
  namespace_id = await makeNamespace("value-write");
});
afterAll(removeNamespaces);

const at = (key_name: string) => ({
  account_id: accountId,
  namespace_id,
  key_name,
});

test("a multipart PUT with value, metadata and expiration_ttl answers result null; GET answers the bytes with an expiration header, GET metadata the metadata, and the key list the name, expiration and metadata, all at once", async () => {
  const key = keyName("full");
  const before = Math.floor(Date.now() / 1000);
  const answer = await call(
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    {
      path: at(key),
      query: { expiration_ttl: 3600 },
      part: { value: bytes("one"), metadata: JSON.stringify({ a: 1 }) },
    },
  );
  expect(answer).toEqual({
    success: true,
    errors: [],
    messages: [],
    result: null,
  });
  const after = Math.floor(Date.now() / 1000);

  const got = await kv.getValue(at(key));
  expect(new TextDecoder().decode(got.body)).toBe("one");
  expect(got.expiration).toBeGreaterThanOrEqual(before + 3600);
  expect(got.expiration).toBeLessThanOrEqual(after + 3600 + 1);
  expect(await kv.getMetadata(at(key))).toEqual({ a: 1 });
  expect(await listedKey(namespace_id, key)).toEqual({
    name: key,
    expiration: got.expiration,
    metadata: { a: 1 },
  });
});

test("a value-only multipart PUT stores the same bytes as an octet-stream PUT", async () => {
  // Every byte value, including bytes that aren't UTF-8.
  const value = Uint8Array.from({ length: 256 }, (_, i) => i);
  const multipart = keyName("multipart");
  const octets = keyName("octets");
  await kv.putValue({ ...at(multipart), value });
  await call(
    "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}",
    { path: at(octets), raw: value },
  );
  const fromMultipart = (await kv.getValue(at(multipart))).body;
  const fromOctets = (await kv.getValue(at(octets))).body;
  expect(fromMultipart).toEqual(value);
  expect(fromOctets).toEqual(value);
});

test("GET of a value written without an expiry has no expiration header, and the key list leaves expiration out", async () => {
  const key = keyName("forever");
  await kv.putValue({ ...at(key), value: bytes("x") });
  const got = await kv.getValue(at(key));
  expect(got).toEqual({ body: bytes("x") });
  expect(await listedKey(namespace_id, key)).toEqual({ name: key });
});

test("an empty value is stored and read as no bytes", async () => {
  const key = keyName("empty");
  await kv.putValue({ ...at(key), value: new Uint8Array() });
  expect((await kv.getValue(at(key))).body).toEqual(new Uint8Array());
});

test("a multipart PUT without a value is refused with 400 10012 'Missing 'value' field' and writes nothing", async () => {
  const key = keyName("novalue");
  const error = await failure(
    kv.putValue({ ...at(key), metadata: { a: 1 } } as never),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10012",
    status: 400,
    message: "Missing 'value' field",
  });
  expect(await listedKey(namespace_id, key)).toBeUndefined();
});
