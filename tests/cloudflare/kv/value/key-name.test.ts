import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bytes,
  expectError,
  failure,
  kv,
  listedKeys,
  makeNamespace,
  removeNamespaces,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-keyname");
});
afterAll(removeNamespaces);

const at = (key_name: string) => ({
  account_id: accountId,
  namespace_id,
  key_name,
});

const tooLong = {
  kind: "invalid input",
  code: "10030",
  status: 414,
  message:
    "{context}UTF-8 encoded length of {length} exceeds key length limit of 512.{end}",
};

test("a key of 512 bytes is taken and one of 513 is refused with 414 10030 by PUT and GET, which count the bytes of the key percent-encoded", async () => {
  const fits = "k".repeat(512);
  await kv.putValue({ ...at(fits), value: bytes("x") });
  expect((await kv.getValue(at(fits))).body).toEqual(bytes("x"));

  const over = "k".repeat(513);
  const put = await failure(kv.putValue({ ...at(over), value: bytes("x") }));
  expectError(put, CloudflareInvalidInputError, tooLong);
  expect(put.message).toBe(
    "put: 'UTF-8 encoded length of 513 exceeds key length limit of 512.'",
  );
  const get = await failure(kv.getValue(at(over)));
  expectError(get, CloudflareInvalidInputError, tooLong);
  expect(get.message).toBe(
    "get: 'UTF-8 encoded length of 513 exceeds key length limit of 512.'",
  );

  // é is 2 bytes of UTF-8 and 6 percent-encoded, %C3%A9.
  await kv.putValue({ ...at("é".repeat(85)), value: bytes("x") });
  const encoded = await failure(
    kv.putValue({ ...at("é".repeat(86)), value: bytes("x") }),
  );
  expectError(encoded, CloudflareInvalidInputError, tooLong);
  expect(encoded.message).toBe(
    "put: 'UTF-8 encoded length of 516 exceeds key length limit of 512.'",
  );
});

test("a bulk PUT takes a key of 512 UTF-8 bytes and refuses one of 513 with 414 10030, and a key that is longer than 512 bytes percent-encoded is then read and deleted only by the bulk calls", async () => {
  const fits = "é".repeat(256);
  const over = `${fits}k`;
  const ns = { account_id: accountId, namespace_id };
  const bulk = await failure(
    kv.putValues({ ...ns, body: [{ key: over, value: bytes("x") }] }),
  );
  expectError(bulk, CloudflareInvalidInputError, {
    kind: "invalid input",
    code: "10030",
    status: 414,
    message:
      'could not put value for key "{key_name}": UTF-8 encoded key length of {length} exceeds limit of 512',
  });
  expect(bulk.message).toBe(
    `could not put value for key "${over}": UTF-8 encoded key length of 513 exceeds limit of 512`,
  );
  expect(await listedKeys(namespace_id, fits)).toEqual([]);

  await kv.putValues({ ...ns, body: [{ key: fits, value: bytes("x") }] });
  expect((await listedKeys(namespace_id, fits)).map((k) => k.name)).toEqual([
    fits,
  ]);
  for (const send of [
    () => kv.getValue(at(fits)),
    () => kv.getMetadata(at(fits)),
    () => kv.deleteValue(at(fits)),
  ]) {
    const error = await failure(send());
    expectError(error, CloudflareInvalidInputError, tooLong);
    expect(error.message).toMatch(/UTF-8 encoded length of 1536 /);
  }
  expect(await kv.getValues({ ...ns, keys: [fits] })).toEqual({
    values: { [fits]: { value: "x", metadata: null } },
  });
  await kv.deleteValues({ ...ns, body: [fits] });
  expect(
    (await listedKeys(namespace_id, "éé")).map((k) => k.name),
  ).not.toContain(fits);
});

test("a key with characters that a URL path escapes, such as / and %, is stored under its name as sent", async () => {
  const key = "a/b%c d?e#f";
  await kv.putValue({ ...at(key), value: bytes("x") });
  expect((await kv.getValue(at(key))).body).toEqual(bytes("x"));
  expect(
    (await listedKeys(namespace_id, "a/")).map((listed) => listed.name),
  ).toEqual([key]);
});
