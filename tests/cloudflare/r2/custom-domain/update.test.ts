import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { failure } from "../helpers.ts";
import {
  attach,
  cleanUp,
  domainCall,
  hostname,
  list,
  makeDomainBucket,
  readUpdated,
} from "./setup.ts";

const ciphers = ["ECDHE-ECDSA-AES128-GCM-SHA256"];
let bucket: string;
let domain: string;

beforeAll(async () => {
  bucket = await makeDomainBucket();
  domain = hostname(bucket);
  await attach(bucket, domain, { enabled: false, minTLS: "1.2", ciphers });
});
afterAll(cleanUp, 120_000);
vi.setConfig({ testTimeout: 120_000 });

const put = (body: unknown, name = domain) =>
  domainCall("PUT", bucket, name, { body });
const settings = async () => {
  const { enabled, minTLS, ciphers } = await readUpdated(bucket, domain);
  return { enabled, minTLS, ciphers };
};
const reset = () => put({ enabled: false, minTLS: "1.2", ciphers });

test("an update without enabled enables the domain", async () => {
  for (const body of [{}, { minTLS: "1.2" }, { ciphers }]) {
    await reset();
    expect((await settings()).enabled).toBe(false);
    await put(body);
    expect((await settings()).enabled, JSON.stringify(body)).toBe(true);
  }
});

test("an update keeps an omitted minTLS, and removes omitted ciphers only when it sends minTLS", async () => {
  await reset();
  for (const body of [{}, { enabled: false }, { ciphers }]) {
    await put(body);
    expect(await settings(), JSON.stringify(body)).toMatchObject({
      minTLS: "1.2",
      ciphers,
    });
  }
  await put({ minTLS: "1.2" });
  expect(await settings()).toEqual({
    enabled: true,
    minTLS: "1.2",
    ciphers: undefined,
  });
});

test("an empty list of ciphers removes them and keeps minTLS", async () => {
  await reset();
  await put({ ciphers: [] });
  expect(await settings()).toEqual({
    enabled: true,
    minTLS: "1.2",
    ciphers: undefined,
  });
});

test("a domain that is still pending accepts an update of every setting", async () => {
  const fresh = hostname(bucket, "pending");
  await attach(bucket, fresh);
  await put({ enabled: false, minTLS: "1.3", ciphers: [] }, fresh);
  const got = await readUpdated(bucket, fresh);
  expect(got).toMatchObject({ enabled: false, minTLS: "1.3" });
  expect(got.status).not.toEqual({ ownership: "active", ssl: "active" });
  await domainCall("DELETE", bucket, fresh);
  expect(await list(bucket)).toHaveLength(1);
});

test("an invalid minTLS changes nothing, and an unknown cipher fails with a 500 after applying enabled", async () => {
  await reset();
  await put({ enabled: true });
  expect(await failure(put({ enabled: false, minTLS: "1.4" }))).toMatchObject({
    status: 400,
    code: "10040",
  });
  expect(await settings()).toEqual({ enabled: true, minTLS: "1.2", ciphers });
  expect(
    await failure(
      put({ enabled: false, minTLS: "1.3", ciphers: ["NOT-A-CIPHER"] }),
    ),
  ).toMatchObject({ status: 500, code: "10001" });
  expect(await settings()).toEqual({ enabled: false, minTLS: "1.2", ciphers });
});

test("updating a domain that isn't attached succeeds without attaching it when the body has no TLS setting", async () => {
  const missing = hostname(bucket, "missing");
  for (const body of [{}, { enabled: true }, { enabled: false }]) {
    expect((await put(body, missing)).result).toMatchObject({
      domain: missing,
    });
  }
  for (const body of [{ minTLS: "1.2" }, { ciphers }]) {
    expect(await failure(put(body, missing))).toMatchObject({
      status: 404,
      code: "10053",
    });
  }
  expect(await list(bucket)).toHaveLength(1);
});
