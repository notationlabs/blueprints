import { Resolver } from "node:dns/promises";
import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  account_id,
  changeRecord,
  cleanUp,
  createRecord,
  deleteRecord,
  failure,
  host,
  listRecords,
  makeWorker,
  onCleanup,
  routing,
  zoneId,
} from "../helpers.ts";

afterAll(cleanUp);

test("an attach adds a proxied read-only AAAA record, which the DNS API can't change or delete, and the DELETE removes it", async () => {
  const service = await makeWorker("record");
  const hostname = host("record");
  const { id } = await routing.putCustomDomain({
    account_id,
    hostname,
    service,
  });
  const before = await listRecords(hostname);
  expect(before).toEqual([
    expect.objectContaining({
      type: "AAAA",
      content: "100::",
      proxied: true,
      meta: { origin_worker_id: id, read_only: true },
    }),
  ]);
  const record = before[0]!.id;
  const readOnly = { status: 400, code: "1043" };
  expect(
    await failure(changeRecord(record, { content: "100::2" })),
  ).toMatchObject(readOnly);
  expect(await failure(deleteRecord(record))).toMatchObject(readOnly);
  expect(
    await failure(
      createRecord({ type: "A", name: hostname, content: "192.0.2.1" }),
    ),
  ).toMatchObject({ status: 400, code: "81062" });
  expect(await listRecords(hostname)).toEqual(before);
  await routing.deleteCustomDomain({ account_id, domain_id: id });
  expect(await listRecords(hostname)).toEqual([]);
});

test("a host name that has an A or CNAME record is refused, with override_existing_dns_record too, and the record stays", async () => {
  const service = await makeWorker("existing");
  for (const [type, content] of [
    ["A", "192.0.2.1"],
    ["CNAME", "example.com"],
  ]) {
    const hostname = host("existing");
    const made = (await createRecord({ type, name: hostname, content }))
      ?.result as { id: string };
    onCleanup(() => deleteRecord(made.id));
    const at = { account_id, hostname, service };
    for (const body of [at, { ...at, override_existing_dns_record: true }])
      expect(
        await failure(routing.putCustomDomain(body as never)),
        type,
      ).toMatchObject({
        status: 409,
        code: "100117",
        matched: { kind: "already exists" },
      });
    expect(await listRecords(hostname)).toEqual([
      expect.objectContaining({ id: made.id, content }),
    ]);
    const { result } = await routing.listCustomDomains({
      account_id,
      hostname,
    });
    expect(result).toEqual([]);
  }
});

test("an attach keeps the TXT, MX and other AAAA records of the host name", async () => {
  const service = await makeWorker("beside");
  const hostname = host("beside");
  for (const body of [
    { type: "TXT", content: "x" },
    { type: "MX", content: "mail.example.com", priority: 1 },
    { type: "AAAA", content: "2001:db8::1" },
  ]) {
    const made = (await createRecord({ ...body, name: hostname }))?.result as {
      id: string;
    };
    onCleanup(() => deleteRecord(made.id));
  }
  await routing.putCustomDomain({ account_id, hostname, service });
  expect((await listRecords(hostname)).map(({ type }) => type).sort()).toEqual([
    "AAAA",
    "AAAA",
    "MX",
    "TXT",
  ]);
});

test("a host name that has its own AAAA record with 100:: is refused, unless override_existing_dns_record takes the record over, and the DELETE then deletes it", async () => {
  const service = await makeWorker("adopt");
  for (const proxied of [true, false]) {
    const hostname = host("adopt");
    const body = {
      type: "AAAA",
      name: hostname,
      content: "100::",
      proxied,
    };
    const own = (await createRecord(body))?.result as { id: string };
    onCleanup(() => deleteRecord(own.id));
    const at = { account_id, hostname, service };
    expect(await failure(routing.putCustomDomain(at))).toMatchObject({
      status: 409,
      code: "100117",
    });
    const { id } = await routing.putCustomDomain({
      ...at,
      override_existing_dns_record: true,
    });
    expect(await listRecords(hostname)).toEqual([
      expect.objectContaining({
        id: own.id,
        meta: { origin_worker_id: id, read_only: true },
      }),
    ]);
    await routing.deleteCustomDomain({ account_id, domain_id: id });
    expect(await listRecords(hostname)).toEqual([]);
  }
});

test("the host name's own AAAA record isn't in the DNS answers while the domain is attached", async () => {
  const service = await makeWorker("hidden");
  const hostname = host("hidden");
  const control = host("control");
  const own = "2001:db8::1";
  for (const name of [hostname, control]) {
    const made = (await createRecord({ type: "AAAA", name, content: own }))
      ?.result as { id: string };
    onCleanup(() => deleteRecord(made.id));
  }
  const zone = await call(
    "GET /zones/{zone_id}",
    { path: { zone_id: zoneId } },
    {},
  );
  const { name_servers } = zone!.result as { name_servers: string[] };
  const server = new Resolver();
  // Asks the zone's own server, because other resolvers keep old answers.
  server.setServers(await server.resolve4(name_servers[0]!));
  // Throws when the server has no answer, and the poll then asks again.
  const answers = (name: string) => server.resolve6(name);
  const wait = { timeout: 120_000, interval: 2_000 };
  for (const name of [hostname, control])
    await expect.poll(() => answers(name), wait).toEqual([own]);
  await routing.putCustomDomain({ account_id, hostname, service });
  await expect.poll(() => answers(hostname), wait).not.toContain(own);
  expect((await answers(hostname)).length).toBeGreaterThan(0);
  expect(await answers(control)).toEqual([own]);
});
