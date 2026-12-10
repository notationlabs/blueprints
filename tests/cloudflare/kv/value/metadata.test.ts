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
  namespace_id = await makeNamespace("value-metadata");
});
afterAll(removeNamespaces);

const at = (key_name: string) => ({
  account_id: accountId,
  namespace_id,
  key_name,
});

const PUT =
  "PUT /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/values/{key_name}";

test.for<[string, unknown]>([
  ["an object", { a: { b: [1, "c"] } }],
  ["a string", "hello"],
  ["a number", 123.5],
  ["a boolean", false],
  ["a list", [1, 2]],
  ["null", null],
])(
  "metadata %s is stored as sent and GET metadata returns it",
  async ([, metadata]) => {
    const key = keyName("meta");
    await kv.putValue({ ...at(key), value: bytes("v"), metadata });
    expect(await kv.getMetadata(at(key))).toEqual(metadata);
    expect(await listedKey(namespace_id, key)).toEqual({ name: key, metadata });
  },
);

test("metadata that isn't JSON is refused with 400 10047 'metadata must be valid json' and writes nothing", async () => {
  const key = keyName("badmeta");
  // The client sends metadata as JSON text, so the text is sent as it is.
  const error = await failure(
    call(
      PUT,
      { path: at(key), part: { value: "v", metadata: "not json" } },
      { errors: [] },
    ),
  );
  expect(error.status).toBe(400);
  expect(error.code).toBe("10047");
  expect(error.message).toBe("metadata must be valid json");
  expect(await listedKey(namespace_id, key)).toBeUndefined();
});

test("metadata of 1024 bytes is taken and of 1025 bytes is refused with 400 10047 naming the size, in a PUT and in a bulk PUT", async () => {
  // A JSON string of n bytes: its quotes and n - 2 characters.
  const ofBytes = (n: number) => "m".repeat(n - 2);
  const fits = keyName("meta1024");
  await kv.putValue({
    ...at(fits),
    value: bytes("v"),
    metadata: ofBytes(1024),
  });
  expect(await kv.getMetadata(at(fits))).toBe(ofBytes(1024));

  const over = keyName("meta1025");
  expectError(
    await failure(
      kv.putValue({ ...at(over), value: bytes("v"), metadata: ofBytes(1025) }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10047",
      status: 400,
      message:
        "metadata size {size} bytes exceeds maximum allowed size of 1024 bytes",
    },
  );
  const error = await failure(
    kv.putValues({
      account_id: accountId,
      namespace_id,
      body: [{ key: over, value: bytes("v"), metadata: ofBytes(1025) }],
    }),
  );
  expectError(error, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10047",
    status: 400,
    message: `could not put value for key "{key_name}": metadata size of {size} exceeds the maximum size of 1024 bytes`,
  });
  expect(error.message).toBe(
    `could not put value for key "${over}": metadata size of 1025 exceeds the maximum size of 1024 bytes`,
  );
  expect(await listedKey(namespace_id, over)).toBeUndefined();
});

test("GET metadata answers result null both for a key written without metadata and for one whose metadata is null, and the key list leaves metadata out for the first and shows null for the second", async () => {
  const none = keyName("nometa");
  const nul = keyName("nullmeta");
  await kv.putValue({ ...at(none), value: bytes("v") });
  await kv.putValue({ ...at(nul), value: bytes("v"), metadata: null });
  for (const key of [none, nul]) {
    expect(
      await call(
        "GET /accounts/{account_id}/storage/kv/namespaces/{namespace_id}/metadata/{key_name}",
        { path: at(key) },
      ),
    ).toEqual({ success: true, errors: [], messages: [], result: null });
  }
  expect(await listedKey(namespace_id, none)).toEqual({ name: none });
  expect(await listedKey(namespace_id, nul)).toEqual({
    name: nul,
    metadata: null,
  });
});
