import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  createCustomDomain,
  getCustomDomain,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  client,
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

// The local resolver caches the NXDOMAIN of a name looked up before its record
// exists, for the zone's negative TTL of 1800 s. So the fetches resolve the
// name at the zone's own nameservers, which don't cache.
async function authoritativeResolver(): Promise<Resolver> {
  const nameservers = await new Resolver().resolveNs(zoneName);
  const ips = await Promise.all(
    nameservers.map(async (ns) => (await new Resolver().resolve4(ns))[0]),
  );
  const resolver = new Resolver();
  resolver.setServers(ips);
  return resolver;
}

async function fetchVia(
  resolver: Resolver,
  url: string,
): Promise<{ status: number; body: string } | { error: string }> {
  let address: string;
  try {
    [address] = await resolver.resolve4(new URL(url).hostname);
  } catch (error: any) {
    return { error: error.code };
  }
  return new Promise((resolve) => {
    const req = request(
      url,
      {
        lookup: (_host, options, callback: any) =>
          options.all
            ? callback(null, [{ address, family: 4 }])
            : callback(null, address, 4),
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve({ status: res.statusCode!, body }));
      },
    );
    req.on("error", (error: any) => resolve({ error: error.code }));
    req.end();
  });
}

test("a custom domain becomes active within 8 minutes, with ownership active no later than ssl, serves the bucket, and answers 401 after a PUT of enabled false", async () => {
  const name = await makeBucket("cd-act");
  buckets.push(name);
  const domain = domainName("act");
  await client.r2.buckets.objects.upload("hello.txt", "hello", {
    account_id: accountId,
    bucket_name: name,
  });

  const at = { account_id: accountId, bucket_name: name, domain };
  await createCustomDomain({ ...at, zoneId, enabled: true });
  const start = Date.now();
  const seconds = (since: number) => (Date.now() - since) / 1000;

  // 1. Poll the status every 5 s for up to 8 minutes and record each change.
  const seen: { ssl: string; ownership: string; seconds: number }[] = [];
  let status: { ssl: string; ownership: string } = { ssl: "", ownership: "" };
  while (seconds(start) < 480) {
    const item = await getCustomDomain(at);
    status = item.result.status;
    const last = seen.at(-1);
    if (last?.ssl !== status.ssl || last?.ownership !== status.ownership) {
      seen.push({ ...status, seconds: seconds(start) });
    }
    if (status.ssl === "active" && status.ownership === "active") break;
    await sleep(5000);
  }
  console.log("status changes", JSON.stringify(seen));
  expect(status).toEqual({ ssl: "active", ownership: "active" });
  for (const { ssl, ownership } of seen) {
    expect(["initializing", "pending", "active"]).toContain(ssl);
    expect(["pending", "active"]).toContain(ownership);
    // A program can wait for `ssl` alone: `ownership` is active by then.
    if (ssl === "active") expect(ownership).toBe("active");
  }

  // 2. Fetch the object over the domain until it is served.
  const resolver = await authoritativeResolver();
  const url = `https://${domain}/hello.txt`;
  let served = await fetchVia(resolver, url);
  while (
    !("status" in served && served.status === 200) &&
    seconds(start) < 540
  ) {
    await sleep(3000);
    served = await fetchVia(resolver, url);
  }
  console.log(`served after ${seconds(start)}s`, JSON.stringify(served));
  expect(served).toEqual({ status: 200, body: "hello" });

  // 3. Disable the domain and fetch until the object is no longer served.
  await updateCustomDomain({ ...at, enabled: false });
  const disabledAt = Date.now();
  let after = await fetchVia(resolver, url);
  while (
    "status" in after &&
    after.status === 200 &&
    seconds(disabledAt) < 120
  ) {
    await sleep(2000);
    after = await fetchVia(resolver, url);
  }
  console.log(
    `after disable, ${seconds(disabledAt)}s`,
    JSON.stringify(after).slice(0, 300),
  );
  // A disabled domain answers like a bucket without public access.
  expect("status" in after && after.status).toBe(401);
});
