import { afterAll, expect, test } from "vitest";
import {
  access,
  account_id,
  cleanUp,
  hostname,
  invalid,
  makeApplication,
  otherZoneId,
  otherZoneName,
  refusal,
  track,
  unique,
  zone_id,
} from "../helpers.ts";

afterAll(cleanUp);

test("the zone's list has the applications with a hostname in the zone, whichever route made them, and not those with a hostname in another zone or without a hostname", async () => {
  const domain = hostname("zone");
  const byAccount = await makeApplication("zone");
  const byZone = await access.createZoneApplication({
    zone_id,
    name: unique("zone"),
    type: "self_hosted",
    domain,
  });
  track.application(byZone.id);
  const other = await makeApplication("other", {
    domain: hostname("other", otherZoneName),
  });
  const spanning = await makeApplication("both", {
    destinations: [domain + "/x", hostname("both", otherZoneName)].map(
      (uri) => ({ type: "public" as const, uri }),
    ),
  });
  const bookmark = await makeApplication("bookmark", {
    type: "bookmark",
    domain: "https://example.com",
  });
  const all = [byAccount, byZone, other, spanning, bookmark].map((a) => a.id);
  const listed = async (zone: string) => {
    const { result } = await access.listZoneApplications({ zone_id: zone });
    const ids = result.map((a) => a.id);
    return all.filter((id) => ids.includes(id));
  };
  expect(await listed(zone_id)).toEqual([byAccount.id, byZone.id]);
  expect(await listed(otherZoneId)).toEqual([other.id]);
});

test("the zone's calls answer 404 for an application of another zone, and refuse a hostname of another zone", async () => {
  const domain = hostname("other", otherZoneName);
  const other = await makeApplication("other", { domain });
  const bookmark = await makeApplication("bookmark", {
    type: "bookmark",
    domain: "https://example.com",
  });
  const spanning = await makeApplication("both", {
    destinations: [hostname("both"), hostname("both", otherZoneName)].map(
      (uri) => ({ type: "public" as const, uri }),
    ),
  });
  const missing = { status: 404, code: 11021 };
  for (const { id: app_id } of [other, bookmark, spanning]) {
    const at = { zone_id, app_id };
    expect(await refusal(access.getZoneApplication(at))).toMatchObject(missing);
    expect(
      await refusal(
        access.updateZoneApplication({
          ...at,
          type: "self_hosted",
          domain: hostname("moved"),
        }),
      ),
    ).toMatchObject(missing);
    expect(await refusal(access.deleteZoneApplication(at))).toMatchObject(
      missing,
    );
  }
  expect(await access.getApplication({ account_id, app_id: other.id })).toEqual(
    other,
  );
  expect(
    await refusal(
      access.createZoneApplication({
        zone_id,
        name: unique("other"),
        type: "self_hosted",
        domain: hostname("other", otherZoneName),
      }),
    ),
  ).toEqual(invalid("app and token domain mismatch"));
});

test("the zone's calls reach the self_hosted, ssh, vnc and mcp_portal applications of the zone, and not the rdp and mcp ones, whose create through the zone is refused with 400, code 12130", async () => {
  const target_criteria = [
    {
      port: 3389,
      protocol: "RDP" as const,
      target_attributes: { hostname: [unique("target")] },
    },
  ];
  for (const [type, reached] of [
    ["self_hosted", true],
    ["ssh", true],
    ["vnc", true],
    ["mcp_portal", true],
    ["rdp", false],
    ["mcp", false],
  ] as const) {
    const input = () => ({
      name: unique("type"),
      type,
      domain: hostname("type"),
      ...(type === "rdp" ? { target_criteria } : {}),
    });
    const app = await makeApplication("type", input());
    const { result } = await access.listZoneApplications({
      zone_id,
      name: app.name,
    });
    expect(
      result.map((a) => a.id),
      type,
    ).toEqual(reached ? [app.id] : []);
    const get = () => access.getZoneApplication({ zone_id, app_id: app.id });
    const create = () => access.createZoneApplication({ zone_id, ...input() });
    if (reached) {
      expect(await get(), type).toEqual(app);
      track.application((await create()).id);
    } else {
      expect(await refusal(get()), type).toMatchObject({
        status: 404,
        code: 11021,
      });
      expect(await refusal(create()), type).toMatchObject({
        status: 400,
        code: 12130,
      });
    }
  }
});
