import { test, expect, afterAll } from "vitest";
import {
  api,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  otherZoneId,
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
  status: 400,
  body: {
    success: false,
    errors: [
      { code: 10040, message: "The JSON you provided was not well formed." },
    ],
    messages: [],
    result: null,
  },
};

const C1 = "ECDHE-RSA-AES128-GCM-SHA256";
const C2 = "ECDHE-ECDSA-AES128-GCM-SHA256";

function ok(result: unknown) {
  return {
    status: 200,
    body: { success: true, errors: [], messages: [], result },
  };
}

// Attaches a new domain to a new bucket and returns the domain's item path.
async function attach(
  label: string,
): Promise<{ domain: string; item: string }> {
  const bucket = await makeBucket(label);
  buckets.push(bucket);
  const domain = domainName(label);
  const res = await api("POST", `/${bucket}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(res.status).toBe(200);
  return { domain, item: `/${bucket}/domains/custom/${domain}` };
}

// The GET result without `status`, which changes while the certificate is issued.
async function stored(item: string) {
  const res = await api("GET", item);
  expect(res.status).toBe(200);
  const { status, ...rest } = res.body.result;
  return rest;
}

test("a PUT that leaves out `enabled` turns a disabled domain back on", async () => {
  const { domain, item } = await attach("cd-upd-en");

  for (const body of [{}, { minTLS: "1.2" }, { ciphers: [C1] }]) {
    expect(await api("PUT", item, { body: { enabled: false } })).toEqual(
      ok({ domain, enabled: false }),
    );
    const res = await api("PUT", item, { body });
    expect(res.status).toBe(200);
    expect(res.body.result.enabled).toBe(true);
    expect((await stored(item)).enabled).toBe(true);
  }
});

test("a PUT keeps a left-out minTLS, and keeps left-out ciphers only when minTLS is also left out", async () => {
  const { domain, item } = await attach("cd-upd-keep");
  const base = { domain, zoneId, zoneName };

  expect(
    await api("PUT", item, { body: { minTLS: "1.1", ciphers: [C1, C2] } }),
  ).toEqual(ok({ domain, minTLS: "1.1", ciphers: [C1, C2], enabled: true }));

  // The result shows only the fields that were sent, plus `enabled`.
  expect(await api("PUT", item, { body: { enabled: false } })).toEqual(
    ok({ domain, enabled: false }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C1, C2],
    enabled: false,
  });

  expect(await api("PUT", item, { body: {} })).toEqual(
    ok({ domain, enabled: true }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C1, C2],
    enabled: true,
  });

  expect(await api("PUT", item, { body: { ciphers: [C2] } })).toEqual(
    ok({ domain, ciphers: [C2], enabled: true }),
  );
  expect(await stored(item)).toEqual({
    ...base,
    minTLS: "1.1",
    ciphers: [C2],
    enabled: true,
  });

  // A minTLS without ciphers removes the ciphers, even when minTLS is unchanged.
  expect(await api("PUT", item, { body: { minTLS: "1.1" } })).toEqual(
    ok({ domain, minTLS: "1.1", enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, minTLS: "1.1", enabled: true });
});

test("a PUT with no body is refused with 400 and changes nothing", async () => {
  const { domain, item } = await attach("cd-upd-nobody");
  await api("PUT", item, { body: { enabled: false, minTLS: "1.2" } });

  expect(await api("PUT", item)).toEqual(notWellFormed);
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    enabled: false,
  });
});

test("`enabled` is set to false and back to true, and a non-boolean `enabled` is refused with 400", async () => {
  const { domain, item } = await attach("cd-upd-bool");
  const base = { domain, zoneId, zoneName };

  expect(await api("PUT", item, { body: { enabled: false } })).toEqual(
    ok({ domain, enabled: false }),
  );
  expect(await stored(item)).toEqual({ ...base, enabled: false });

  expect(await api("PUT", item, { body: { enabled: true } })).toEqual(
    ok({ domain, enabled: true }),
  );
  expect(await stored(item)).toEqual({ ...base, enabled: true });

  await api("PUT", item, { body: { enabled: false } });
  for (const enabled of ["true", "false", 1, null]) {
    expect(await api("PUT", item, { body: { enabled } })).toEqual(
      notWellFormed,
    );
  }
  expect(await stored(item)).toEqual({ ...base, enabled: false });
});

test("a PUT repeated with the same body gives the same result, and the next GET shows the change", async () => {
  const { domain, item } = await attach("cd-upd-idem");
  const body = { enabled: false, minTLS: "1.2", ciphers: [C1, C2] };
  const expected = ok({
    domain,
    minTLS: "1.2",
    ciphers: [C1, C2],
    enabled: false,
  });

  expect(await api("PUT", item, { body })).toEqual(expected);
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    minTLS: "1.2",
    ciphers: [C1, C2],
    enabled: false,
  });
  expect(await api("PUT", item, { body })).toEqual(expected);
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
  const { domain, item } = await attach("cd-upd-extra");
  const bucket = item.split("/")[1];
  const other = domainName("cd-upd-other");

  for (const body of [
    { foo: 1 },
    { zoneId: otherZoneId },
    { zoneId: "0".repeat(32) },
    { domain: other },
  ]) {
    expect(await api("PUT", item, { body })).toEqual(
      ok({ domain, enabled: true }),
    );
  }
  expect(await stored(item)).toEqual({
    domain,
    zoneId,
    zoneName,
    enabled: true,
  });
  const list = await api("GET", `/${bucket}/domains/custom`);
  expect(list.body.result.domains.map((d: any) => d.domain)).toEqual([domain]);
});
