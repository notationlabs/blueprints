import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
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
  namespace_id = await makeNamespace("value-expiry");
});
afterAll(removeNamespaces);

const at = (key_name: string) => ({
  account_id: accountId,
  namespace_id,
  key_name,
});

const now = () => Math.floor(Date.now() / 1000);

test("expiration_ttl below 60 is refused with 400 10034 and 60 is taken", async () => {
  const key = keyName("ttl");
  expectError(
    await failure(
      kv.putValue({ ...at(key), value: bytes("x"), expiration_ttl: 59 }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message:
        "put: 'Invalid expiration_ttl of 59. Expiration TTL must be at least 60.'",
    },
  );
  expectError(
    await failure(
      kv.putValue({ ...at(key), value: bytes("x"), expiration_ttl: 0 }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10034",
      status: 400,
      message:
        "put: 'Invalid expiration_ttl of 0. Please specify integer greater than 0.'",
    },
  );
  expect(await listedKey(namespace_id, key)).toBeUndefined();
  const before = now();
  await kv.putValue({ ...at(key), value: bytes("x"), expiration_ttl: 60 });
  const listed = await listedKey(namespace_id, key);
  expect(listed?.expiration).toBeGreaterThanOrEqual(before + 60);
  expect(listed?.expiration).toBeLessThanOrEqual(now() + 61);
});

test("an expiration less than 60 seconds ahead is refused with 400 10033, as is one in the past", async () => {
  const key = keyName("exp");
  const soon = now() + 30;
  expectError(
    await failure(
      kv.putValue({ ...at(key), value: bytes("x"), expiration: soon }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10033",
      status: 400,
      message: `put: 'Invalid expiration of ${soon}. Expiration times must be at least 60 seconds in the future.'`,
    },
  );
  const past = now() - 100;
  expectError(
    await failure(
      kv.putValue({ ...at(key), value: bytes("x"), expiration: past }),
    ),
    CloudflareInvalidInputError,
    {
      kind: "invalid input",
      code: "10033",
      status: 400,
      message: `put: 'Invalid expiration of ${past}. Please specify integer greater than the current number of seconds since the UNIX epoch.'`,
    },
  );
  expect(await listedKey(namespace_id, key)).toBeUndefined();
  const later = now() + 120;
  await kv.putValue({ ...at(key), value: bytes("x"), expiration: later });
  expect(await listedKey(namespace_id, key)).toEqual({
    name: key,
    expiration: later,
  });
});

test("with both expiration and expiration_ttl, expiration_ttl sets the expiry", async () => {
  const key = keyName("both");
  const before = now();
  await kv.putValue({
    ...at(key),
    value: bytes("x"),
    expiration: before + 100_000,
    expiration_ttl: 3600,
  });
  const listed = await listedKey(namespace_id, key);
  expect(listed?.expiration).toBeGreaterThanOrEqual(before + 3600);
  expect(listed?.expiration).toBeLessThanOrEqual(now() + 3601);
});
