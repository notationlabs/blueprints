import { afterAll, beforeAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  bytes,
  keyName,
  kv,
  listedKey,
  makeNamespace,
  removeNamespaces,
  until,
} from "./helpers.ts";

let namespace_id: string;
beforeAll(async () => {
  namespace_id = await makeNamespace("value-never-returned");
});
afterAll(removeNamespaces);

test("every call of a key answers without the account_id and the namespace_id, and the reads give an expiration for the expiration_ttl of the write", async () => {
  const ns = { account_id: accountId, namespace_id };
  const key = keyName("never-returned");
  const written = await kv.putValues({
    ...ns,
    body: [
      {
        key,
        value: bytes("v"),
        metadata: { m: 1 },
        expiration_ttl: 3600,
      },
    ],
  });
  const { result: entry } = await until(
    () => listedKey(namespace_id, key),
    (found) => found !== undefined,
  );
  expect(entry).toMatchObject({ expiration: expect.any(Number) });
  expectLeftOut(
    {
      putValues: written,
      putValue: await kv.putValue({
        ...ns,
        key_name: key,
        value: bytes("v"),
        metadata: { m: 1 },
        expiration_ttl: 3600,
      }),
      getValue: await kv.getValue({ ...ns, key_name: key }),
      listKeys: await kv.listKeys(ns),
      getMetadata: await kv.getMetadata({ ...ns, key_name: key }),
      getValues: await kv.getValues({ ...ns, keys: [key] }),
      deleteValue: await kv.deleteValue({ ...ns, key_name: key }),
      deleteValues: await kv.deleteValues({ ...ns, body: [key] }),
    },
    { ...ns, expiration_ttl: 3600 },
  );
});
