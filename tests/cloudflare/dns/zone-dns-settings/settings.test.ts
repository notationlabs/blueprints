import { expect, test } from "vitest";
import { dns, zone_id } from "../helpers.ts";

// Other tests and users share the zone, so this only reads the settings.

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
