import { afterAll, expect, test } from "vitest";
import {
  account_id,
  cleanUp,
  host,
  makeWorker,
  otherZoneId,
  routing,
  zoneId,
  zoneName,
} from "../helpers.ts";

afterAll(cleanUp);

test("the list filters by hostname, service, zone and flags, and returns pages", async () => {
  const service = await makeWorker("list");
  const on = host("list");
  const previews = host("list");
  await routing.putCustomDomain({ account_id, hostname: on, service });
  await routing.putCustomDomain({
    account_id,
    hostname: previews,
    service,
    enabled: false,
    previews_enabled: true,
  });
  const list = async (query: object) =>
    (await routing.listCustomDomains({ account_id, service, ...query })).result
      .map(({ hostname }) => hostname)
      .sort();
  const both = [on, previews].sort();
  expect(await list({})).toEqual(both);
  expect(await list({ hostname: on })).toEqual([on]);
  expect(await list({ hostname: on.slice(0, -1) })).toEqual([]);
  expect(await list({ zone_id: zoneId })).toEqual(both);
  expect(await list({ zone_id: otherZoneId })).toEqual([]);
  expect(await list({ zone_name: zoneName })).toEqual(both);
  expect(await list({ environment: "production" })).toEqual(both);
  expect(await list({ enabled: true })).toEqual([on]);
  expect(await list({ enabled: false })).toEqual([previews]);
  expect(await list({ previews_enabled: true })).toEqual([previews]);
  expect(await list({ previews_enabled: false })).toEqual([on]);

  const page = (page: number) =>
    routing.listCustomDomains({ account_id, service, per_page: 1, page });
  const first = await page(1);
  const second = await page(2);
  expect(first.result_info).toEqual({
    page: 1,
    per_page: 1,
    count: 1,
    total_count: 2,
  });
  expect(
    [...first.result, ...second.result].map((d) => d.hostname).sort(),
  ).toEqual(both);
  expect((await page(3)).result).toEqual([]);
});
