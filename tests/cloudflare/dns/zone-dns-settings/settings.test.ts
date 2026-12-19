import { expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { dns, failure, zone_id } from "../helpers.ts";

// Other tests and users share the zone, so no request here changes a setting.

test("the GET returns every setting of the zone", async () => {
  expect(await dns.getDnsSettings({ zone_id })).toEqual({
    nameservers: { type: "cloudflare.standard" },
    ns_ttl: 86400,
    soa: {
      mname: null,
      rname: "dns.cloudflare.com",
      refresh: 10000,
      retry: 2400,
      expire: 604800,
      min_ttl: 1800,
      ttl: 3600,
    },
    flatten_all_cnames: false,
    multi_provider: false,
    secondary_overrides: false,
    zone_mode: "standard",
    internal_dns: { reference_zone_id: null },
  });
});

test("a PATCH without a setting, or with an unknown one, returns the settings and changes nothing", async () => {
  const before = await dns.getDnsSettings({ zone_id });
  expect(await dns.updateDnsSettings({ zone_id })).toEqual(before);
  const answer = await call(
    "PATCH /zones/{zone_id}/dns_settings",
    { path: { zone_id }, body: { unknown: true } },
    {},
  );
  expect(answer).toMatchObject({ success: true, result: before });
  expect(await dns.getDnsSettings({ zone_id })).toEqual(before);
});

test("a TTL out of its range, an unknown zone mode, and flattening on a Free zone are refused and change nothing", async () => {
  const before = await dns.getDnsSettings({ zone_id });
  for (const [body, code, kind] of [
    [{ ns_ttl: 29 }, "1008", "invalid input"],
    [{ ns_ttl: 86401 }, "1008", "invalid input"],
    [{ zone_mode: "unknown" }, "1003", "refused"],
    [{ flatten_all_cnames: true }, "1003", "refused"],
  ] as const)
    expect(
      await failure(
        dns.updateDnsSettings({ zone_id, ...body } as never).then(async () => {
          // The zone is shared, so a change that is accepted is undone.
          await dns.updateDnsSettings({
            zone_id,
            ns_ttl: before.ns_ttl,
            flatten_all_cnames: before.flatten_all_cnames,
            zone_mode: before.zone_mode,
          });
        }),
      ),
      JSON.stringify(body),
    ).toMatchObject({ status: 400, code, matched: { kind } });
  expect(await dns.getDnsSettings({ zone_id })).toEqual(before);
});
