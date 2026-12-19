import { afterAll, expect, test } from "vitest";
import {
  account_id,
  cleanUp,
  deleteWorker,
  failure,
  host,
  listRecords,
  makeWorker,
  routing,
  zoneId,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

test("an attach by host name alone finds the zone, assigns an id and a certificate, and the GET and the list return the domain at once", async () => {
  const service = await makeWorker("attach");
  const hostname = host("attach");
  const made = await routing.putCustomDomain({ account_id, hostname, service });
  const domain = {
    id: expect.stringMatching(/^[0-9a-f]{40}$/),
    hostname,
    service,
    zone_id: zoneId,
    zone_name: zoneName,
    enabled: true,
    previews_enabled: false,
    cert_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
  };
  expect(made).toEqual({ ...domain, environment: "" });
  const read = { ...made, environment: "production" };
  expect(
    await routing.getCustomDomain({ account_id, domain_id: made.id }),
  ).toEqual(read);
  const { result } = await routing.listCustomDomains({ account_id, hostname });
  expect(result).toEqual([read]);
});

test("a PUT of an attached domain returns the flags that it omits to their defaults, and keeps the id and the certificate", async () => {
  const service = await makeWorker("update");
  const at = { account_id, hostname: host("update"), service };
  const made = await routing.putCustomDomain(at);
  expect(
    await routing.putCustomDomain({
      ...at,
      enabled: false,
      previews_enabled: true,
    }),
  ).toEqual({ ...made, enabled: false, previews_enabled: true });
  const key = { account_id, domain_id: made.id };
  expect(await routing.getCustomDomain(key)).toMatchObject({
    enabled: false,
    previews_enabled: true,
  });
  expect(await routing.putCustomDomain(at)).toEqual(made);
  expect(await routing.getCustomDomain(key)).toMatchObject({
    enabled: true,
    previews_enabled: false,
  });
});

test("a PUT for another Worker is refused and changes nothing, unless it sends override_existing_origin", async () => {
  const first = await makeWorker("first");
  const second = await makeWorker("second");
  const hostname = host("reassign");
  const made = await routing.putCustomDomain({
    account_id,
    hostname,
    service: first,
  });
  const move = { account_id, hostname, service: second };
  expect(await failure(routing.putCustomDomain(move))).toMatchObject({
    status: 409,
    code: "100116",
    matched: { kind: "already exists" },
  });
  const at = { account_id, domain_id: made.id };
  expect((await routing.getCustomDomain(at)).service).toBe(first);
  expect(
    await routing.putCustomDomain({ ...move, override_existing_origin: true }),
  ).toEqual({ ...made, service: second });
  expect((await routing.getCustomDomain(at)).service).toBe(second);
  expect(
    (await routing.listCustomDomains({ account_id, hostname })).result,
  ).toHaveLength(1);
});

test("a DELETE removes the domain, a second DELETE and a GET are refused, and a new attach has the same id and another certificate", async () => {
  const service = await makeWorker("delete");
  const at = { account_id, hostname: host("delete"), service };
  const made = await routing.putCustomDomain(at);
  const key = { account_id, domain_id: made.id };
  await routing.deleteCustomDomain(key);
  const missing = {
    status: 404,
    code: "100114",
    matched: { kind: "not found" },
  };
  expect(await failure(routing.deleteCustomDomain(key))).toMatchObject(missing);
  expect(await failure(routing.getCustomDomain(key))).toMatchObject(missing);
  const again = await routing.putCustomDomain(at);
  expect(again.id).toBe(made.id);
  expect(again.cert_id).not.toBe(made.cert_id);
});

test("deleting the Worker deletes its domain and the domain's DNS record", async () => {
  const service = await makeWorker("worker");
  const hostname = host("worker");
  const { id } = await routing.putCustomDomain({
    account_id,
    hostname,
    service,
  });
  expect(await listRecords(hostname)).toHaveLength(1);
  await deleteWorker(service);
  expect(
    await failure(routing.getCustomDomain({ account_id, domain_id: id })),
  ).toMatchObject({ status: 404, code: "100114" });
  expect(await listRecords(hostname)).toEqual([]);
});
