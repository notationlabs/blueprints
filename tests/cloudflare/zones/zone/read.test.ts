import { expect, test } from "vitest";
import {
  accountId,
  failure,
  unknown,
  zone_id,
  zoneName,
  zones,
} from "../helpers.ts";

const names = async (query: object) =>
  (await zones.listZones(query)).result.map(({ name }) => name);

test("a GET returns the zone, and one of an unknown zone is refused with 403", async () => {
  const zone = await zones.getZone({ zone_id });
  expect(zone).toMatchObject({
    id: zone_id,
    name: zoneName,
    status: "active",
    type: "full",
    paused: false,
    development_mode: expect.any(Number),
    account: { id: accountId, name: expect.any(String) },
    vanity_name_servers: [],
    original_name_servers: null,
    original_registrar: null,
    original_dnshost: null,
    meta: {
      step: expect.any(Number),
      custom_certificate_quota: 0,
      page_rule_quota: 3,
      phishing_detected: false,
    },
    plan: { legacy_id: "free", name: "Free Website" },
  });
  expect(zone.name_servers).toHaveLength(2);
  for (const absent of ["verification_key", "cname_suffix"])
    expect(zone).not.toHaveProperty(absent);
  expect(await failure(zones.getZone({ zone_id: unknown }))).toMatchObject({
    status: 403,
    code: "9109",
    matched: { kind: "not found" },
  });
});

test("the list filters by name, account, type and status, and an unknown account is refused", async () => {
  const account = { id: accountId };
  expect(await names({ name: zoneName, account })).toEqual([zoneName]);
  expect(
    await names({ name: `contains:${zoneName.slice(1, -1)}`, per_page: 50 }),
  ).toContain(zoneName);
  for (const none of [
    { name: "none.example" },
    { name: zoneName, type: "partial" },
    { name: zoneName, status: "pending" },
    { name: zoneName, status: "unknown" },
  ])
    expect(await names(none), JSON.stringify(Object.keys(none))).toEqual([]);
  expect(
    await names({ name: zoneName, type: "full,partial", status: "active" }),
  ).toEqual([zoneName]);
  expect(
    await failure(zones.listZones({ account: { id: unknown } })),
  ).toMatchObject({
    status: 400,
    code: "70503",
    matched: { kind: "not found" },
  });
});

test("the list returns pages, and a page past the end is empty", async () => {
  const { result, result_info } = await zones.listZones({ per_page: 100 });
  expect(result).toHaveLength(result_info.total_count);
  const one = await zones.listZones({ per_page: 1 });
  expect(one.result).toHaveLength(1);
  expect(one.result_info).toEqual({
    page: 1,
    per_page: 1,
    count: 1,
    total_count: result.length,
    total_pages: result.length,
  });
  const past = await zones.listZones({ page: 99 });
  expect(past.result).toEqual([]);
});
