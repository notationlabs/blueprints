import { afterAll, expect, test } from "vitest";
import * as mail from "../../email-sending/helpers.ts";
import * as workers from "../../workers-routing/helpers.ts";
import {
  at,
  below,
  cleanUp,
  create,
  dns,
  failure,
  zone_id,
} from "../helpers.ts";

afterAll(async () => {
  const results = await Promise.allSettled([
    cleanUp(),
    mail.cleanUp(),
    workers.cleanUp(),
  ]);
  for (const result of results)
    if (result.status === "rejected") throw result.reason;
});

/** Tries every call that changes or deletes the record, which all must fail. */
async function locked(dns_record_id: string, code: string) {
  const { type, name, content, priority } = await dns.getRecord({
    zone_id,
    dns_record_id,
  });
  const key = { zone_id, dns_record_id };
  const same = { type, name, content, priority } as never as {
    type: "AAAA";
    name: string;
    content: string;
  };
  for (const [label, send] of Object.entries({
    patch: () => dns.updateRecord({ ...key, comment: "x" }),
    put: () => dns.replaceRecord({ ...key, ...same, comment: "x" }),
    delete: () => dns.deleteRecord(key),
    batch: () =>
      dns.batchRecords({ zone_id, deletes: [{ id: dns_record_id }] }),
  }))
    expect(await failure(send()), label).toMatchObject({
      status: 400,
      code,
      matched: { kind: "refused" },
    });
}

test("the record of a Workers custom domain can't be changed or deleted, and takes a TXT record beside it but no A record", async () => {
  const { account_id, host, makeWorker, routing } = workers;
  const service = await makeWorker("managed");
  const hostname = host("managed");
  const { id } = await routing.putCustomDomain({
    account_id,
    hostname,
    service,
  });
  const [record] = await at(hostname);
  expect(record!.meta).toEqual({ origin_worker_id: id, read_only: true });
  await locked(record!.id!, "1043");
  expect(
    await failure(create({ type: "A", name: hostname, content: "192.0.2.1" })),
  ).toMatchObject({
    status: 400,
    code: "81062",
    matched: { kind: "already exists" },
  });
  const text = await create({ type: "TXT", name: hostname, content: "x" });
  expect(await at(hostname)).toHaveLength(2);
  await dns.deleteRecord({ zone_id, dns_record_id: text.id });
});

test("the records of a sending domain other than its DMARC record can't be changed or deleted", async () => {
  const { name } = await mail.makeDomain("managed");
  const records = (await below(name)).filter(
    (r) => !r.name!.startsWith("_dmarc."),
  );
  expect(records.map(({ type }) => type).sort()).toEqual([
    "MX",
    "MX",
    "MX",
    "TXT",
    "TXT",
  ]);
  for (const { meta } of records)
    expect(meta).toMatchObject({ email_routing: true, read_only: true });
  await locked(records.find((r) => r.type === "MX")!.id!, "1046");
  await locked(records.find((r) => r.type === "TXT")!.id!, "1046");
});
