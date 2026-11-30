import { randomBytes } from "node:crypto";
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

// The tests attach names under this zone only. Never attach its apex.
export const zoneName = "test-zone.example";
export const zoneId = "00000000000000000000000000000000";

// A second zone in the account. Tests use it only to send a zone that doesn't
// contain the domain.
export const otherZoneName = "other-zone.example";
export const otherZoneId = "11111111111111111111111111111111";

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
