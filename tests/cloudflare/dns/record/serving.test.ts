import { Resolver } from "node:dns/promises";
import { afterAll, expect, test } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import { a, cleanUp, dns, name, zone_id } from "../helpers.ts";

afterAll(cleanUp);

test("the zone's name server answers with a new record, and with its changed content, within two minutes", async () => {
  const zone = await call("GET /zones/{zone_id}", { path: { zone_id } }, {});
  const { name_servers } = zone!.result as { name_servers: string[] };
  const server = new Resolver();
  // Asks the zone's own server, because other resolvers keep old answers.
  server.setServers(await server.resolve4(name_servers[0]!));
  const host = name("served");
  const answers = (content: string) =>
    expect
      .poll(() => server.resolve4(host).catch(() => []), {
        timeout: 120_000,
        interval: 1_000,
      })
      .toEqual([content]);
  const { id } = await a(host, { ttl: 60 });
  await answers("192.0.2.1");
  await dns.updateRecord({ zone_id, dns_record_id: id, content: "192.0.2.2" });
  await answers("192.0.2.2");
});
