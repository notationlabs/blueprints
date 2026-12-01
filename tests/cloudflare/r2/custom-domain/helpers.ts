import { randomBytes } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { setTimeout as sleep } from "node:timers/promises";
import {
  api,
  bucketName,
  deleteBucket,
  type Jurisdiction,
} from "../bucket/helpers";

export {
  accountId,
  api,
  bucketName,
  client,
  type ApiResponse,
  type Jurisdiction,
} from "../bucket/helpers";

function zoneSetting(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Set ${name} in .env to run the R2 custom domain tests.`);
  }
  return value;
}

// A zone in the test account. The tests attach names under it, and never its
// apex.
export const zoneName = zoneSetting("CLOUDFLARE_TEST_ZONE_NAME");
export const zoneId = zoneSetting("CLOUDFLARE_TEST_ZONE_ID");

// A second zone in the account. Tests use it only to send a zone that doesn't
// contain the domain.
export const otherZoneName = zoneSetting("CLOUDFLARE_TEST_OTHER_ZONE_NAME");
export const otherZoneId = zoneSetting("CLOUDFLARE_TEST_OTHER_ZONE_ID");

export function domainName(label: string, zone: string = zoneName): string {
  return `bp-${label}-${randomBytes(4).toString("hex")}.${zone}`;
}

// Removes every custom domain of the bucket, then deletes the bucket. A bucket
// that is already gone is ignored.
export async function deleteBucketAndDomains(
  name: string,
  jurisdiction: Jurisdiction = "default",
): Promise<void> {
  const headers = { "cf-r2-jurisdiction": jurisdiction };
  const list = await api("GET", `/${name}/domains/custom`, { headers });
  const domains: { domain: string }[] = list.body.result?.domains ?? [];
  for (const { domain } of domains) {
    await api("DELETE", `/${name}/domains/custom/${domain}`, { headers });
  }
  await deleteBucket(name, jurisdiction);
}

// Makes a bucket for a test and returns its name. The caller registers it for
// cleanup with deleteBucketAndDomains.
export async function makeBucket(
  label: string,
  jurisdiction: Jurisdiction = "default",
): Promise<string> {
  const name = bucketName(label);
  const res = await api("POST", "", {
    body: { name },
    headers: { "cf-r2-jurisdiction": jurisdiction },
  });
  if (!res.body.success) {
    throw new Error(`create of ${name} failed: ${JSON.stringify(res.body)}`);
  }
  return name;
}

// The API token can't read the zone's DNS records. So the tests look at the
// records from outside, at the zone's own nameservers. These don't cache, so
// an NXDOMAIN from them is not a negative-cache artifact.
export async function authoritativeResolver(): Promise<Resolver> {
  const nameservers = await new Resolver().resolveNs(zoneName);
  const ips = await Promise.all(
    nameservers.map(async (ns) => (await new Resolver().resolve4(ns))[0]),
  );
  const resolver = new Resolver();
  resolver.setServers(ips);
  return resolver;
}

export interface Lookup {
  // "records" if any of A, AAAA or CNAME has an answer. "NXDOMAIN" if the name
  // doesn't exist. "NODATA" if the name exists without these records.
  state: "records" | "NXDOMAIN" | "NODATA";
  a: string[];
  aaaa: string[];
  cname: string[];
}

export async function lookup(
  resolver: Resolver,
  domain: string,
): Promise<Lookup> {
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
export async function pollUntil(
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
