import { Resolver } from "node:dns/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { test, expect, afterAll } from "vitest";
import {
  api,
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

// The API token can't read the zone's DNS records. So the tests look at the
// records from outside, at the zone's own nameservers. These don't cache, so
// an NXDOMAIN from them is not a negative-cache artifact.
async function authoritativeResolver(): Promise<Resolver> {
  const nameservers = await new Resolver().resolveNs(zoneName);
  const ips = await Promise.all(
    nameservers.map(async (ns) => (await new Resolver().resolve4(ns))[0]),
  );
  const resolver = new Resolver();
  resolver.setServers(ips);
  return resolver;
}

interface Lookup {
  // "records" if any of A, AAAA or CNAME has an answer. "NXDOMAIN" if the name
  // doesn't exist. "NODATA" if the name exists without these records.
  state: "records" | "NXDOMAIN" | "NODATA";
  a: string[];
  aaaa: string[];
  cname: string[];
}

async function lookup(resolver: Resolver, domain: string): Promise<Lookup> {
  const codes: string[] = [];
  const query = async (fn: () => Promise<string[]>) => {
    try {
      return await fn();
    } catch (error: any) {
      codes.push(error.code);
      return [];
    }
  };
  const a = await query(() => resolver.resolve4(domain));
  const aaaa = await query(() => resolver.resolve6(domain));
  const cname = await query(() => resolver.resolveCname(domain));
  for (const code of codes) {
    if (code !== "ENOTFOUND" && code !== "ENODATA") {
      throw new Error(`DNS query for ${domain} failed with ${code}`);
    }
  }
  const state =
    a.length + aaaa.length + cname.length > 0
      ? "records"
      : codes.includes("ENOTFOUND")
        ? "NXDOMAIN"
        : "NODATA";
  return { state, a, aaaa, cname };
}

// Queries the name every 3 s until `done` holds or `limit` seconds pass.
// Returns the last answer and the seconds it took.
async function pollUntil(
  resolver: Resolver,
  domain: string,
  done: (l: Lookup) => boolean,
  limit: number,
): Promise<{ last: Lookup; seconds: number }> {
  const start = Date.now();
  const seconds = () => (Date.now() - start) / 1000;
  let last = await lookup(resolver, domain);
  while (!done(last) && seconds() < limit) {
    await sleep(3000);
    last = await lookup(resolver, domain);
  }
  return { last, seconds: seconds() };
}

async function attach(bucket: string, domain: string) {
  const res = await api("POST", `/${bucket}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(res.status).toBe(200);
}

test("an attach adds a DNS record for the domain; a DELETE of the domain removes it", async () => {
  const resolver = await authoritativeResolver();
  const bucket = await makeBucket("cd-dns");
  buckets.push(bucket);
  const domain = domainName("dns");

  expect((await lookup(resolver, domain)).state).toBe("NXDOMAIN");

  await attach(bucket, domain);
  const added = await pollUntil(
    resolver,
    domain,
    (l) => l.state === "records",
    180,
  );
  console.log(`after attach, ${added.seconds}s`, JSON.stringify(added.last));
  expect(added.last.state).toBe("records");

  const deleted = await api("DELETE", `/${bucket}/domains/custom/${domain}`);
  expect(deleted.status).toBe(200);
  const removed = await pollUntil(
    resolver,
    domain,
    (l) => l.state !== "records",
    180,
  );
  console.log(
    `after DELETE of domain, ${removed.seconds}s`,
    JSON.stringify(removed.last),
  );
  expect(removed.last.state).toBe("NXDOMAIN");
});

test("a delete of the bucket while the domain is attached removes the domain's DNS record", async () => {
  const resolver = await authoritativeResolver();
  const bucket = await makeBucket("cd-dns-b");
  buckets.push(bucket);
  const domain = domainName("dnsb");

  expect((await lookup(resolver, domain)).state).toBe("NXDOMAIN");

  await attach(bucket, domain);
  const added = await pollUntil(
    resolver,
    domain,
    (l) => l.state === "records",
    180,
  );
  console.log(`after attach, ${added.seconds}s`, JSON.stringify(added.last));
  expect(added.last.state).toBe("records");

  const deleted = await api("DELETE", `/${bucket}`);
  expect(deleted.status).toBe(200);
  const removed = await pollUntil(
    resolver,
    domain,
    (l) => l.state !== "records",
    180,
  );
  console.log(
    `after DELETE of bucket, ${removed.seconds}s`,
    JSON.stringify(removed.last),
  );
  expect(removed.last.state).toBe("NXDOMAIN");
});
