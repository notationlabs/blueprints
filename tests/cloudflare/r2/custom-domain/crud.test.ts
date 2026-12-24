import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  bucketCall,
  failure,
  inJurisdiction,
  makeBucket,
  settle,
} from "../helpers.ts";
import {
  attach,
  cleanUp,
  dnsRecords,
  domainCall,
  hostname,
  list,
  makeDomainBucket,
  read,
  readUpdated,
  trackDomain,
  zoneId,
} from "./setup.ts";

afterAll(cleanUp, 120_000);

test("an attached domain is returned by the list and the read, and gets a proxied CNAME record that the DNS calls can't change", async () => {
  const bucket = await makeDomainBucket();
  const domain = hostname(bucket);
  expect(await list(bucket)).toEqual([]);
  const made = await attach(bucket, domain);
  expect(made.result).toEqual({ domain, enabled: true, zoneId });
  const got = await read(bucket, domain);
  expect(got).toMatchObject({ domain, enabled: true, zoneId });
  expect(got.zoneName).toBe(process.env.CLOUDFLARE_TEST_ZONE_NAME);
  expect(Object.keys(got.status!).sort()).toEqual(["ownership", "ssl"]);
  expect(got).not.toHaveProperty("minTLS");
  expect(got).not.toHaveProperty("ciphers");
  const listed = await list(bucket);
  expect(listed).toHaveLength(1);
  expect(Object.keys(listed[0]!).sort()).toEqual(Object.keys(got).sort());

  const [record, ...others] = await dnsRecords(domain);
  expect(others).toEqual([]);
  expect(record).toMatchObject({
    type: "CNAME",
    content: "public.r2.dev",
    proxied: true,
    meta: { r2_bucket: bucket, read_only: true },
  });
  const path = { zone_id: zoneId, dns_record_id: record!.id };
  const route = "/zones/{zone_id}/dns_records/{dns_record_id}";
  for (const change of [
    () => call(`PATCH ${route}`, { path, body: { comment: "x" } }),
    () => call(`DELETE ${route}`, { path }),
  ]) {
    expect(await failure(change())).toMatchObject({
      status: 400,
      code: "1052",
    });
  }

  const removed = await domainCall("DELETE", bucket, domain);
  expect(removed.result).toEqual({ domain });
  expect(await dnsRecords(domain)).toEqual([]);
  expect(await list(bucket)).toEqual([]);
  expect(await failure(read(bucket, domain))).toMatchObject({
    status: 404,
    code: "10053",
  });
  expect((await domainCall("DELETE", bucket, domain)).result).toEqual({
    domain,
  });
});

test("a create needs domain, zoneId and enabled, and stores minTLS and ciphers", async () => {
  const bucket = await makeDomainBucket();
  const domain = hostname(bucket);
  const body = { domain, zoneId, enabled: true };
  trackDomain(bucket, domain);
  for (const omitted of ["domain", "zoneId", "enabled"] as const) {
    const { [omitted]: _, ...rest } = body;
    const refused = domainCall("POST", bucket, undefined, { body: rest });
    expect(await failure(refused), omitted).toMatchObject({
      status: 400,
      code: "10040",
    });
  }
  expect(await list(bucket)).toEqual([]);
  expect(await dnsRecords(domain)).toEqual([]);

  const settings = {
    enabled: false,
    minTLS: "1.2",
    ciphers: ["ECDHE-ECDSA-AES128-GCM-SHA256"],
  };
  await attach(bucket, domain, settings);
  expect(await read(bucket, domain)).toMatchObject(settings);
});

test("a failed create with an invalid minTLS or cipher leaves no domain and no DNS record", async () => {
  const bucket = await makeDomainBucket();
  for (const [label, sent, status, code] of [
    ["tls", { minTLS: "1.4" }, 400, "10040"],
    ["cipher", { ciphers: ["NOT-A-CIPHER"] }, 500, "10001"],
  ] as const) {
    const domain = hostname(bucket, label);
    expect(await failure(attach(bucket, domain, sent))).toMatchObject({
      status,
      code,
    });
    expect(await dnsRecords(domain)).toEqual([]);
  }
  expect(await list(bucket)).toEqual([]);
});

test("a domain in use, a zone that doesn't match and an existing DNS record are refused", async () => {
  const bucket = await makeDomainBucket();
  const other = await makeDomainBucket();
  const domain = hostname(bucket);
  await attach(bucket, domain, { enabled: true });
  const before = await read(bucket, domain);
  expect(await failure(attach(bucket, domain))).toMatchObject({
    status: 409,
    code: "10052",
  });
  expect(await read(bucket, domain)).toMatchObject({
    enabled: before.enabled,
  });
  for (const target of [bucket, other]) {
    const again = attach(target, domain, { enabled: false, minTLS: "1.3" });
    expect(await failure(again)).toMatchObject({
      status: 409,
      code: "10052",
      message: "Domain already in use.",
    });
  }
  expect(await read(bucket, domain)).toMatchObject({
    enabled: before.enabled,
  });
  expect(await read(bucket, domain)).not.toHaveProperty("minTLS");
  expect(await failure(domainCall("DELETE", other, domain))).toMatchObject({
    status: 409,
    code: "10052",
  });
  await domainCall("PUT", other, domain, { body: { enabled: false } });
  expect(await readUpdated(bucket, domain)).toMatchObject({ enabled: true });

  const second = hostname(bucket, "b");
  for (const [sent, code] of [
    [
      { domain: second, zoneId: process.env.CLOUDFLARE_TEST_OTHER_ZONE_ID },
      "10051",
    ],
    [{ domain: `${bucket}.example.com` }, "10051"],
    [{ domain: second, zoneId: "0".repeat(32) }, "10057"],
  ] as const) {
    expect(await failure(attach(bucket, second, sent))).toMatchObject({
      status: 400,
      code,
    });
  }
  expect(await dnsRecords(second)).toEqual([]);

  const taken = hostname(bucket, "taken");
  const path = { zone_id: zoneId };
  const record = await call<{ result: { id: string } }>(
    "POST /zones/{zone_id}/dns_records",
    { path, body: { type: "A", name: taken, content: "192.0.2.1" } },
  );
  try {
    expect(await failure(attach(bucket, taken))).toMatchObject({
      status: 409,
      code: "10056",
    });
    expect(await dnsRecords(taken)).toMatchObject([{ type: "A" }]);
  } finally {
    await call("DELETE /zones/{zone_id}/dns_records/{dns_record_id}", {
      path: { ...path, dns_record_id: record.result.id },
    });
  }
});

test("a hostname with uppercase letters is refused but leaves a DNS record, which attaching and removing the lowercase hostname deletes", async () => {
  const bucket = await makeDomainBucket();
  const lower = hostname(bucket, "upper");
  const domain = lower.replace("upper", "UPPER");
  try {
    expect(await failure(attach(bucket, domain))).toMatchObject({
      status: 400,
      code: "10051",
    });
    expect(await list(bucket)).toEqual([]);
    expect(await dnsRecords(lower)).toMatchObject([
      { type: "CNAME", meta: { r2_bucket: bucket, read_only: true } },
    ]);
  } finally {
    await attach(bucket, lower, { enabled: false });
    await domainCall("DELETE", bucket, lower);
  }
  expect(await dnsRecords(lower)).toEqual([]);
});

test("with a hostname in another case, the read finds nothing, the delete only disables the domain and the update of enabled applies", async () => {
  const bucket = await makeDomainBucket();
  const domain = hostname(bucket, "case");
  await attach(bucket, domain, { minTLS: "1.2" });
  const upper = domain.toUpperCase();
  const notFound = { status: 404, code: "10053" };
  expect(await failure(read(bucket, upper))).toMatchObject(notFound);
  await domainCall("DELETE", bucket, upper);
  expect(await readUpdated(bucket, domain)).toMatchObject({ enabled: false });
  await domainCall("PUT", bucket, upper, { body: { enabled: true } });
  expect(await readUpdated(bucket, domain)).toMatchObject({ enabled: true });
  const tls = domainCall("PUT", bucket, upper, { body: { minTLS: "1.3" } });
  expect(await failure(tls)).toMatchObject(notFound);
  expect(await readUpdated(bucket, domain)).toMatchObject({ minTLS: "1.2" });
});

test("a removed hostname can be attached to another bucket at once, in any zone of the account", async () => {
  const bucket = await makeDomainBucket();
  const other = await makeDomainBucket();
  const domain = hostname(bucket, "reuse");
  await attach(bucket, domain);
  await domainCall("DELETE", bucket, domain);
  await attach(other, domain);
  expect(await read(other, domain)).toMatchObject({ domain });

  const elsewhere = `${bucket}.${process.env.CLOUDFLARE_TEST_OTHER_ZONE_NAME}`;
  const zone = process.env.CLOUDFLARE_TEST_OTHER_ZONE_ID;
  await attach(bucket, elsewhere, { zoneId: zone, enabled: false });
  expect(await read(bucket, elsewhere)).toMatchObject({ zoneId: zone });
});

test("an eu bucket's domains are reached only with the eu header", async () => {
  const bucket = await makeBucket("domain-eu", "eu");
  const domain = hostname(bucket);
  const body = { domain, zoneId, enabled: true };
  const jurisdiction = "eu";
  expect(
    await failure(domainCall("POST", bucket, undefined, { body })),
  ).toMatchObject({ status: 404, code: "10006" });
  try {
    await domainCall("POST", bucket, undefined, { body, jurisdiction });
    const listed = await domainCall<{ domains: unknown[] }>(
      "GET",
      bucket,
      undefined,
      { jurisdiction },
    );
    expect(listed.result.domains).toMatchObject([{ domain }]);
    expect(await failure(list(bucket))).toMatchObject({ code: "10006" });
    expect(await dnsRecords(domain)).toMatchObject([
      { meta: { r2_bucket: `eu_${bucket}` } },
    ]);
  } finally {
    await settle(domainCall("DELETE", bucket, domain, { jurisdiction }));
  }
});

test("deleting a bucket removes its custom domains' DNS records, and the domain calls then find no bucket", async () => {
  const bucket = await makeDomainBucket();
  const domain = hostname(bucket);
  await attach(bucket, domain);
  await bucketCall("DELETE", bucket, "", { header: inJurisdiction() });
  expect(await dnsRecords(domain)).toEqual([]);
  for (const call of [
    () => read(bucket, domain),
    () => list(bucket),
    () => domainCall("PUT", bucket, domain, { body: { enabled: true } }),
    () => domainCall("DELETE", bucket, domain),
    () =>
      domainCall("POST", bucket, undefined, {
        body: { domain, zoneId, enabled: true },
      }),
  ]) {
    expect(await failure(call())).toMatchObject({
      status: 404,
      code: "10006",
    });
  }
});
