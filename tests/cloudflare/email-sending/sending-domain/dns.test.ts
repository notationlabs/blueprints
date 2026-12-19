import { afterAll, expect, test } from "vitest";
import {
  cleanUp,
  deleteRecord,
  domain,
  email,
  failure,
  domainRecords,
  makeDomain,
  settled,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

const shape = (name: string) =>
  [
    `MX cf-bounce.${name}`,
    `MX cf-bounce.${name}`,
    `MX cf-bounce.${name}`,
    `TXT _dmarc.${name}`,
    `TXT cf-bounce._domainkey.${name}`,
    `TXT cf-bounce.${name}`,
  ].sort();
const summary = (records: readonly { type: string; name: string }[]) =>
  records.map(({ type, name }) => `${type} ${name}`).sort();

test("a create adds three MX, an SPF and a DKIM record that are locked, and a DMARC record that isn't", async () => {
  const { tag, name } = await makeDomain("records");
  const records = await domainRecords(name);
  expect(summary(records)).toEqual(shape(name));
  const needed = await email.listSendingDomainRecords({
    zone_id,
    subdomain_id: tag,
  });
  expect(summary(needed)).toEqual(shape(name));
  for (const record of records) {
    const dmarc = record.name.startsWith("_dmarc.");
    expect(record.meta, record.name).toEqual(
      dmarc ? {} : { email_routing: true, read_only: true },
    );
    if (dmarc) await deleteRecord(record.id);
    else
      expect(await failure(deleteRecord(record.id))).toMatchObject({
        status: 400,
        code: "1046",
      });
  }
  expect(await domainRecords(name)).toHaveLength(5);
});

test("a DELETE removes the locked records and leaves the DMARC record", async () => {
  const { tag, name } = await makeDomain("leave");
  await email.deleteSendingDomain({ zone_id, subdomain_id: tag });
  await expect
    .poll(() => domainRecords(name).then(summary), { timeout: 60_000 })
    .toEqual([`TXT _dmarc.${name}`]);
});

test("a preview lists the records that a create would add and reports each as missing, and adds nothing", async () => {
  const name = domain("preview");
  const { records, errors } = await email.previewSendingDomain({
    zone_id,
    name,
  });
  expect(summary(records)).toEqual(shape(name));
  expect(errors).toHaveLength(6);
  for (const { code, missing } of errors) {
    expect(code).toMatch(/\.missing$/);
    expect(records).toContainEqual(missing);
  }
  expect(await domainRecords(name)).toEqual([]);
  const result = await email.listSendingDomains({ zone_id });
  expect(result.filter((d) => d.name === name)).toEqual([]);
});

test("the status is ready once the records exist, and unconfigured without the DMARC record until the fix call adds it again", async () => {
  const { tag, name } = await makeDomain("status");
  const at = { zone_id, subdomain_id: tag };
  const ready = await email.getSendingDomainDnsStatus(at);
  expect(ready).toMatchObject({ status: "ready", errors: [] });
  expect(summary(ready.records)).toEqual(shape(name));
  const dmarc = (await domainRecords(name)).find((r) =>
    r.name.startsWith("_dmarc."),
  )!;
  await deleteRecord(dmarc.id);
  const broken = await email.getSendingDomainDnsStatus(at);
  expect({
    status: broken.status,
    codes: broken.errors.map(({ code }) => code),
  }).toEqual({ status: "unconfigured", codes: ["dmarc.missing"] });
  const fixed = await email.fixSendingDomainRecords(at);
  expect(summary(fixed.records)).toEqual(shape(name));
  await settled(name);
  expect((await email.getSendingDomainDnsStatus(at)).status).toBe("ready");
});
