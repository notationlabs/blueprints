import { expect, test } from "vitest";
import { failure, unknown, zone_id, zones } from "../helpers.ts";

const undocumented = [
  "ech",
  "filter_logs_to_cloudflare",
  "log_to_cloudflare",
  "long_lived_grpc",
  "minify",
  "mobile_redirect",
  "pq_keyex",
  "visitor_ip",
];

test("the list returns the settings with their values and whether the zone's plan can change them", async () => {
  const settings = new Map(
    (await zones.listSettings({ zone_id })).map((s) => [s.id, s]),
  );
  expect([...settings.keys()]).toEqual(expect.arrayContaining(undocumented));
  expect(settings.get("advanced_ddos")).toMatchObject({ editable: false });
  expect(settings.get("ssl")).toMatchObject({ editable: true });
  expect(settings.get("proxy_read_timeout")).toMatchObject({
    value: "125",
    editable: false,
  });
  expect(settings.get("browser_cache_ttl")!.value).toEqual(expect.any(Number));
  expect(settings.get("ciphers")!.value).toEqual(expect.any(Array));
  expect(settings.get("security_header")!.value).toEqual({
    strict_transport_security: expect.any(Object),
  });
});

test("a GET of one setting returns the same value as the list", async () => {
  const list = await zones.listSettings({ zone_id });
  for (const id of [
    "ssl",
    "browser_cache_ttl",
    "ciphers",
    "development_mode",
  ]) {
    const one = await zones.getSetting({ zone_id, setting_id: id });
    const { value, editable } = list.find((s) => s.id === id)!;
    expect(one, id).toMatchObject({ id, value, editable });
    expect("certificate_status" in one, id).toBe(id === "ssl");
    expect("time_remaining" in one, id).toBe(id === "development_mode");
    if (id === "ciphers") expect(one.modified_on).toBeNull();
    if (id === "browser_cache_ttl")
      expect(one).not.toHaveProperty("modified_on");
  }
});

test("a setting that doesn't exist is refused, and so is an unknown zone", async () => {
  for (const setting_id of ["unknown", "ssl_recommender"])
    expect(
      await failure(zones.getSetting({ zone_id, setting_id })),
    ).toMatchObject({
      status: 400,
      code: "1003",
      matched: { kind: "not found" },
    });
  for (const send of [
    () => zones.getSetting({ zone_id: unknown, setting_id: "ssl" }),
    () => zones.listSettings({ zone_id: unknown }),
  ])
    expect(await failure(send())).toMatchObject({
      status: 403,
      code: "9109",
      matched: { kind: "not found" },
    });
});
