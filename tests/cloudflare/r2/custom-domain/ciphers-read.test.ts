import { test, expect, afterAll } from "vitest";
import {
  createCustomDomain,
  getCustomDomain,
  listCustomDomains,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const C1 = "ECDHE-RSA-AES128-GCM-SHA256";

// Reads the GET item result and the GET list entry, and checks whether each
// has a `ciphers` member at all. `toEqual` would not tell an absent member
// from one whose value is undefined.
async function readCiphers(bucket: string, domain: string) {
  const at = { account_id: accountId, bucket_name: bucket };
  const item = await getCustomDomain({ ...at, domain });
  const list = await listCustomDomains(at);
  const entry = list.result.domains.find((d) => d.domain === domain)!;
  return {
    item: "ciphers" in item.result ? item.result.ciphers : "absent",
    list: "ciphers" in entry ? entry.ciphers : "absent",
  };
}

test("GET leaves out the ciphers member when no ciphers are set, after a PUT of an empty list, and after a PUT of minTLS 1.3 with an empty list", async () => {
  const bucket = await makeBucket("cd-ciph-read");
  buckets.push(bucket);
  const domain = domainName("cd-ciph-read");
  const item = { account_id: accountId, bucket_name: bucket, domain };
  const absent = { item: "absent", list: "absent" };

  await createCustomDomain({ ...item, zoneId, enabled: true });
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // An empty list on a domain without ciphers.
  await updateCustomDomain({ ...item, ciphers: [] });
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // An empty list on a domain with ciphers.
  await updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1] });
  expect(await readCiphers(bucket, domain)).toEqual({ item: [C1], list: [C1] });
  await updateCustomDomain({ ...item, ciphers: [] });
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // minTLS 1.3 with an empty list, on a domain with ciphers.
  await updateCustomDomain({ ...item, minTLS: "1.2", ciphers: [C1] });
  await updateCustomDomain({ ...item, minTLS: "1.3", ciphers: [] });
  expect(await readCiphers(bucket, domain)).toEqual(absent);
  const { status, ...stored } = (await getCustomDomain(item)).result;
  expect(stored.minTLS).toBe("1.3");
});
