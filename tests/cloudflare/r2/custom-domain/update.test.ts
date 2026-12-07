import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { CloudflareInvalidInputError } from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  otherZoneId,
  r2,
  zoneId,
  zoneName,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const notWellFormed = {
  kind: "invalid input",
  code: "10040",
  status: 400,
  message: "The JSON you provided was not well formed.",
  callMayHaveApplied: false,
};

const C1 = "ECDHE-RSA-AES128-GCM-SHA256";
const C2 = "ECDHE-ECDSA-AES128-GCM-SHA256";

type Item = { account_id: string; bucket_name: string; domain: string };

// Attaches a new domain to a new bucket and returns the domain's identifiers.
async function attach(label: string): Promise<Item> {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const item = { account_id: accountId, bucket_name: bucket };
  const domain = domainName(label);
  await r2.createCustomDomain({ ...item, domain, zoneId, enabled: true });
  return { ...item, domain };
}

// A PUT with no body, or with body fields that the client doesn't send. The
// client always sends a body, of only the fields that the call names.
function rawPut(item: Item, body?: unknown) {
  return call(
    "PUT /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom/{domain}",
    { path: item, body },
  );
}

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: Item) {
  const { status, ...rest } = (await r2.getCustomDomain(item)).result;
  return rest;
}

test("a PUT that leaves out `enabled` turns a disabled domain back on", async () => {
  const item = await attach("cd-upd-en");
  const { domain } = item;

  for (const body of [{}, { minTLS: "1.2" as const }, { ciphers: [C1] }]) {
    expect(await r2.updateCustomDomain({ ...item, enabled: false })).toEqual(
      ok({ domain, enabled: false }),
    );
    const res = await r2.updateCustomDomain({ ...item, ...body });
    expect(res.result.enabled).toBe(true);
    expect((await stored(item)).enabled).toBe(true);
  }
});

test("a PUT keeps a left-out minTLS, and keeps left-out ciphers only when minTLS is also left out", async () => {
  const item = await attach("cd-upd-keep");
  const { domain } = item;
  const base = { domain, zoneId, zoneName };

  expect(
    await r2.updateCustomDomain({ ...item, minTLS: "1.1", ciphers: [C1, C2] }),
  ).toEqual(ok({ domain, minTLS: "1.1", ciphers: [C1, C2], enabled: true }));

  // The result shows only the fields that were sent, plus `enabled`.
  expect(await r2.updateCustomDomain({ ...item, enabled: false })).toEqual(
    ok({ domain, enabled: false }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C1, C2],
    enabled: false,
  });

  expect(await r2.updateCustomDomain(item)).toEqual(
    ok({ domain, enabled: true }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C1, C2],
    enabled: true,
  });

  expect(await r2.updateCustomDomain({ ...item, ciphers: [C2] })).toEqual(
    ok({ domain, ciphers: [C2], enabled: true }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C2],
    enabled: true,
  });

  // A minTLS without ciphers removes the ciphers, even when minTLS is unchanged.
  expect(await r2.updateCustomDomain({ ...item, minTLS: "1.1" })).toEqual(
    ok({ domain, minTLS: "1.1", enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, minTLS: "1.1", enabled: true });
});

test("a PUT with no body is refused with 400 and changes nothing", async () => {
  const item = await attach("cd-upd-nobody");
  await r2.updateCustomDomain({ ...item, enabled: false, minTLS: "1.2" });

  const refused = await failure(rawPut(item));
  expect({
    status: refused.status,
    code: refused.code,
    message: refused.message,
  }).toEqual({
    status: notWellFormed.status,
    code: notWellFormed.code,
    message: notWellFormed.message,
  });
  expect(await stored(item)).toEqual({
    domain: item.domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    enabled: false,
  });
});

test("`enabled` is set to false and back to true, and a non-boolean `enabled` is refused with 400", async () => {
  const item = await attach("cd-upd-bool");
  const { domain } = item;
  const base = { domain, zoneId, zoneName };

  expect(await r2.updateCustomDomain({ ...item, enabled: false })).toEqual(
    ok({ domain, enabled: false }),
  );
  expect(await stored(item)).toEqual({ ...base, enabled: false });

  expect(await r2.updateCustomDomain({ ...item, enabled: true })).toEqual(
    ok({ domain, enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, enabled: true });

  await r2.updateCustomDomain({ ...item, enabled: false });
  for (const enabled of ["true", "false", 1, null]) {
    expectError(
      await failure(r2.updateCustomDomain({ ...item, enabled } as never)),
      CloudflareInvalidInputError,
      notWellFormed,
    );
  }
  expect(await stored(item)).toEqual({ ...base, enabled: false });
});

test("a PUT repeated with the same body gives the same result, and the next GET shows the change", async () => {
  const item = await attach("cd-upd-idem");
  const { domain } = item;
  const body = {
    enabled: false,
    minTLS: "1.2" as const,
    ciphers: [C1, C2],
  };
  const expected = ok({
    domain,
    minTLS: "1.2",
    ciphers: [C1, C2],
    enabled: false,
  });

  expect(await r2.updateCustomDomain({ ...item, ...body })).toEqual(expected);
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    ciphers: [C1, C2],
    enabled: false,
  });
  expect(await r2.updateCustomDomain({ ...item, ...body })).toEqual(expected);
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    ciphers: [C1, C2],
    enabled: false,
  });
});

test("a PUT ignores unknown properties and a `domain` or `zoneId` in the body", async () => {
  const item = await attach("cd-upd-extra");
  const { domain } = item;
  const other = domainName("cd-upd-other");

  for (const body of [
    { foo: 1 },
    { zoneId: otherZoneId },
    { zoneId: "0".repeat(32) },
    { domain: other },
  ]) {
    expect(await rawPut(item, body)).toEqual(ok({ domain, enabled: true }));
  }
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    enabled: true,
  });
  const list = await r2.listCustomDomains(item);
  expect(list.result.domains.map((d) => d.domain)).toEqual([domain]);
});
