import { Resolver } from "node:dns/promises";
import { connect } from "node:tls";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  createCustomDomain,
  getCustomDomain,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
  zoneName,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

type Version = "TLSv1" | "TLSv1.1" | "TLSv1.2" | "TLSv1.3";
const versions: Version[] = ["TLSv1", "TLSv1.1", "TLSv1.2", "TLSv1.3"];

// A handshake either succeeds with the offered version, or fails with the
// error code of the client.
type Handshake = { protocol: string } | { error: string };

// The error code when the server answers the ClientHello with a
// protocol_version alert (alert number 70). This is the server's refusal, not
// a limit of the local client.
const serverRefused = { error: "ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION" };

// The local resolver caches the NXDOMAIN of a name looked up before its record
// exists, for the zone's negative TTL of 1800 s. So the test resolves the name
// at the zone's own nameservers, which don't cache.
async function authoritativeResolver(): Promise<Resolver> {
  const nameservers = await new Resolver().resolveNs(zoneName);
  const ips = await Promise.all(
    nameservers.map(async (ns) => (await new Resolver().resolve4(ns))[0]),
  );
  const resolver = new Resolver();
  resolver.setServers(ips);
  return resolver;
}

// Offers exactly one TLS version. Node's OpenSSL offers TLS 1.0 and 1.1 only
// with security level 0, so the cipher string sets it.
async function handshake(
  resolver: Resolver,
  domain: string,
  version: Version,
): Promise<Handshake> {
  let address: string;
  try {
    [address] = await resolver.resolve4(domain);
  } catch (error: any) {
    return { error: error.code };
  }
  return new Promise((resolve) => {
    const socket = connect({
      host: address,
      port: 443,
      servername: domain,
      minVersion: version,
      maxVersion: version,
      ciphers: "DEFAULT@SECLEVEL=0",
      timeout: 10_000,
    });
    socket.on("secureConnect", () => {
      resolve({ protocol: socket.getProtocol()! });
      socket.end();
    });
    socket.on("timeout", () => {
      resolve({ error: "TIMEOUT" });
      socket.destroy();
    });
    socket.on("error", (error: any) => resolve({ error: error.code }));
  });
}

async function handshakes(
  resolver: Resolver,
  domain: string,
): Promise<Record<Version, Handshake>> {
  const result = {} as Record<Version, Handshake>;
  for (const version of versions) {
    result[version] = await handshake(resolver, domain, version);
  }
  return result;
}

// A PUT of minTLS took effect at the edge within 30 s in the runs seen, so
// 60 s leaves a margin.
const appliedWithin = 60;

async function waitFor(
  check: () => Promise<boolean>,
  seconds: number,
): Promise<number> {
  const start = Date.now();
  while (!(await check()) && Date.now() - start < seconds * 1000) {
    await sleep(5000);
  }
  return (Date.now() - start) / 1000;
}

test("an active domain without minTLS accepts TLS 1.0 to 1.3, and within 60 s of a PUT of minTLS the edge refuses lower versions with a protocol_version alert", async () => {
  // The zone's own minimum TLS version. When it is higher than 1.0 the test
  // can't tell the domain's default from the zone's setting.
  const zone = await fetch(
    `https://api.cloudflare.com/client/v4/zones/${zoneId}/settings/min_tls_version`,
    {
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    },
  ).then((res) => res.json() as Promise<any>);
  console.log("zone min_tls_version", zone.result?.value);

  const bucket = await makeBucket("cd-tls-hs");
  buckets.push(bucket);
  const domain = domainName("tls-hs");
  const item = { account_id: accountId, bucket_name: bucket, domain };
  await createCustomDomain({ ...item, zoneId, enabled: true });

  // 1. Wait up to 8 minutes for the certificate and the ownership check.
  let status: { ssl: string; ownership: string } = { ssl: "", ownership: "" };
  const activeAfter = await waitFor(async () => {
    status = (await getCustomDomain(item)).result.status;
    return status.ssl === "active" && status.ownership === "active";
  }, 480);
  console.log(`active after ${activeAfter}s`);
  expect(status).toEqual({ ssl: "active", ownership: "active" });
  const { status: _, ...stored } = (await getCustomDomain(item)).result;
  expect(stored).toEqual({ domain, zoneId, zoneName, enabled: true });

  // 2. Wait until the edge completes a TLS 1.2 handshake with the domain's
  //    certificate, then try each version.
  const resolver = await authoritativeResolver();
  const servedAfter = await waitFor(
    async () => "protocol" in (await handshake(resolver, domain, "TLSv1.2")),
    180,
  );
  console.log(`TLS 1.2 handshake after ${servedAfter}s more`);
  const unset = await handshakes(resolver, domain);
  console.log("minTLS never set", JSON.stringify(unset));
  expect(unset).toEqual({
    TLSv1: { protocol: "TLSv1" },
    "TLSv1.1": { protocol: "TLSv1.1" },
    "TLSv1.2": { protocol: "TLSv1.2" },
    "TLSv1.3": { protocol: "TLSv1.3" },
  });

  // 3. Set minTLS 1.2 and wait up to 3 minutes for the edge to refuse 1.1.
  await updateCustomDomain({ ...item, minTLS: "1.2" });
  const tls12After = await waitFor(
    async () => "error" in (await handshake(resolver, domain, "TLSv1.1")),
    180,
  );
  console.log(`minTLS 1.2 applied after ${tls12After}s`);
  expect(tls12After).toBeLessThan(appliedWithin);
  const tls12 = await handshakes(resolver, domain);
  console.log("minTLS 1.2", JSON.stringify(tls12));
  expect(tls12).toEqual({
    TLSv1: serverRefused,
    "TLSv1.1": serverRefused,
    "TLSv1.2": { protocol: "TLSv1.2" },
    "TLSv1.3": { protocol: "TLSv1.3" },
  });

  // 4. Set minTLS 1.3 and wait up to 3 minutes for the edge to refuse 1.2.
  await updateCustomDomain({ ...item, minTLS: "1.3" });
  const tls13After = await waitFor(
    async () => "error" in (await handshake(resolver, domain, "TLSv1.2")),
    180,
  );
  console.log(`minTLS 1.3 applied after ${tls13After}s`);
  expect(tls13After).toBeLessThan(appliedWithin);
  const tls13 = await handshakes(resolver, domain);
  console.log("minTLS 1.3", JSON.stringify(tls13));
  expect(tls13).toEqual({
    TLSv1: serverRefused,
    "TLSv1.1": serverRefused,
    "TLSv1.2": serverRefused,
    "TLSv1.3": { protocol: "TLSv1.3" },
  });
});
