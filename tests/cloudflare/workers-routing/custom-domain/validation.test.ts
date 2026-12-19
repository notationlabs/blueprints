import { afterAll, beforeAll, expect, test } from "vitest";
import {
  account_id,
  cleanUp,
  failure,
  host,
  makeWorker,
  otherZoneId,
  routing,
  unique,
  zoneId,
} from "../helpers.ts";

let service: string;
beforeAll(async () => {
  service = await makeWorker("validation");
});
afterAll(cleanUp);

const refused = async (body: object) =>
  failure(routing.putCustomDomain({ account_id, ...body } as never));
const invalid = (code: string, status = 400) => ({
  status,
  code,
  matched: { kind: "invalid input" },
});
const notFound = (code: string) => ({
  status: 404,
  code,
  matched: { kind: "not found" },
});

test("a PUT without a hostname or a service is refused", async () => {
  expect(await refused({ service, zone_id: zoneId })).toMatchObject(
    invalid("100111"),
  );
  expect(
    await refused({ hostname: host("required"), zone_id: zoneId }),
  ).toMatchObject(invalid("10091", 404));
});

test("a host name in no zone of the account is refused", async () => {
  expect(
    await refused({ hostname: `${unique("nozone")}.example.com`, service }),
  ).toMatchObject(invalid("10082"));
});

test("a PUT for a Worker that doesn't exist is refused", async () => {
  expect(
    await refused({ hostname: host("noworker"), service: unique("none") }),
  ).toMatchObject(notFound("10007"));
});

test("a host name outside the zone, in upper case, with a wildcard or with a space is refused", async () => {
  const name = host("host");
  for (const [hostname, code] of [
    ["bp-wr.example.com", "100112"],
    [name.toUpperCase(), "100112"],
    [`*.${name}`, "100113"],
    [`a b.${name}`, "100113"],
  ] as const)
    expect(
      await refused({ hostname, service, zone_id: zoneId }),
      hostname,
    ).toMatchObject(invalid(code));
});

test("a zone_id or a zone_name of another zone is refused", async () => {
  const at = { hostname: host("zone"), service };
  expect(await refused({ ...at, zone_id: otherZoneId })).toMatchObject(
    invalid("100112"),
  );
  expect(await refused({ ...at, zone_name: "example.com" })).toMatchObject(
    notFound("10083"),
  );
});

test("a PUT with both enabled and previews_enabled false is refused", async () => {
  const at = { hostname: host("flags"), service, enabled: false };
  expect(await refused(at)).toMatchObject(invalid("100159"));
  expect(await refused({ ...at, previews_enabled: false })).toMatchObject(
    invalid("100159"),
  );
});

test("a PUT with an environment that the Worker doesn't have is refused", async () => {
  expect(
    await refused({ hostname: host("env"), service, environment: "none" }),
  ).toMatchObject(notFound("10092"));
});

test("a GET and a DELETE of an unknown id are refused", async () => {
  const key = { account_id, domain_id: "0".repeat(40) };
  for (const call of [
    () => routing.getCustomDomain(key),
    () => routing.deleteCustomDomain(key),
  ])
    expect(await failure(call())).toMatchObject(notFound("100114"));
});
