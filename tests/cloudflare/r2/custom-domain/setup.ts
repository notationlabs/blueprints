import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  accountId,
  bucketCall,
  makeBucket,
  removeBuckets,
  settle,
  type Jurisdiction,
  inJurisdiction,
} from "../helpers.ts";

export const zoneId = process.env.CLOUDFLARE_TEST_ZONE_ID!;
const zoneName = process.env.CLOUDFLARE_TEST_ZONE_NAME!;

export const DOMAINS = "/domains/custom";

/** A hostname of the test zone that is unique to the bucket. */
export const hostname = (bucket: string, label = "a") =>
  `${label}-${bucket}.${zoneName}`;

export interface Domain {
  domain: string;
  enabled: boolean;
  minTLS?: string;
  ciphers?: string[];
  zoneId?: string;
  zoneName?: string;
  status?: { ownership: string; ssl: string };
}

type Request = {
  body?: unknown;
  jurisdiction?: Jurisdiction;
};

export function domainCall<Result = Domain>(
  method: string,
  bucket: string,
  domain?: string,
  { body, jurisdiction }: Request = {},
) {
  const suffix = domain === undefined ? DOMAINS : `${DOMAINS}/{domain}`;
  return bucketCall<Result>(method, bucket, suffix, {
    body,
    path: { domain },
    header: inJurisdiction(jurisdiction),
  });
}

export async function read(bucket: string, domain: string) {
  return (await domainCall("GET", bucket, domain)).result;
}

/**
 * Reads the domain after an update. A read straight after one can return the
 * previous settings.
 */
export async function readUpdated(bucket: string, domain: string) {
  await new Promise((done) => setTimeout(done, 5_000));
  return read(bucket, domain);
}

export async function list(bucket: string) {
  return (await domainCall<{ domains: Domain[] }>("GET", bucket)).result
    .domains;
}

interface DnsRecord {
  id: string;
  type: string;
  content: string;
  proxied: boolean;
  meta: { r2_bucket?: string; read_only?: boolean };
}

export async function dnsRecords(name: string) {
  const answer = await call<{ result: DnsRecord[] }>(
    "GET /zones/{zone_id}/dns_records",
    { path: { zone_id: zoneId }, query: { name: name.toLowerCase() } },
  );
  return answer.result;
}

const attached: { bucket: string; domain: string }[] = [];

/** Records a domain for `cleanUp`. */
export function trackDomain(bucket: string, domain: string) {
  attached.push({ bucket, domain });
  return domain;
}

export async function attach(
  bucket: string,
  domain: string,
  body: Record<string, unknown> = {},
) {
  trackDomain(bucket, domain);
  return domainCall("POST", bucket, undefined, {
    body: { domain, zoneId, enabled: true, ...body },
  });
}

export async function makeDomainBucket() {
  return makeBucket("domain");
}

/** Throws with the hostnames that remain, after it has tried all of them. */
export async function cleanUp() {
  const left: string[] = [];
  for (const { bucket, domain } of attached.splice(0)) {
    const remove = () => settle(domainCall("DELETE", bucket, domain));
    let deleted = await remove();
    // The delete sometimes fails with a 500 that doesn't repeat.
    if (!deleted.ok && deleted.error.status === 500) deleted = await remove();
    // 10006 is NoSuchBucket, and a deleted bucket has no domains. 10052 says
    // that the hostname is attached to another bucket.
    if (!deleted.ok && !["10006", "10052"].includes(deleted.error.code!)) {
      left.push(`${domain}: ${deleted.error.message}`);
    }
  }
  await removeBuckets();
  if (left.length > 0) throw new Error(`domains left: ${left.join("; ")}`);
}

export { accountId };
