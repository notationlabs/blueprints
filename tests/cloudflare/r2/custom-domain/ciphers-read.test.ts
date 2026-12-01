import { test, expect, afterAll } from "vitest";
import {
  api,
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
  const item = await api("GET", `/${bucket}/domains/custom/${domain}`);
  expect(item.status).toBe(200);
  const list = await api("GET", `/${bucket}/domains/custom`);
  const entry = list.body.result.domains.find((d: any) => d.domain === domain);
  return {
    item: "ciphers" in item.body.result ? item.body.result.ciphers : "absent",
    list: "ciphers" in entry ? entry.ciphers : "absent",
  };
}

test("GET leaves out the ciphers member when no ciphers are set, after a PUT of an empty list, and after a PUT of minTLS 1.3 with an empty list", async () => {
  const bucket = await makeBucket("cd-ciph-read");
  buckets.push(bucket);
  const domain = domainName("cd-ciph-read");
  const item = `/${bucket}/domains/custom/${domain}`;
  const absent = { item: "absent", list: "absent" };

  const created = await api("POST", `/${bucket}/domains/custom`, {
    body: { domain, zoneId, enabled: true },
  });
  expect(created.status).toBe(200);
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // An empty list on a domain without ciphers.
  expect((await api("PUT", item, { body: { ciphers: [] } })).status).toBe(200);
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // An empty list on a domain with ciphers.
  await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1] } });
  expect(await readCiphers(bucket, domain)).toEqual({ item: [C1], list: [C1] });
  expect((await api("PUT", item, { body: { ciphers: [] } })).status).toBe(200);
  expect(await readCiphers(bucket, domain)).toEqual(absent);

  // minTLS 1.3 with an empty list, on a domain with ciphers.
  await api("PUT", item, { body: { minTLS: "1.2", ciphers: [C1] } });
  const tls13 = await api("PUT", item, {
    body: { minTLS: "1.3", ciphers: [] },
  });
  expect(tls13.status).toBe(200);
  expect(await readCiphers(bucket, domain)).toEqual(absent);
  const { status, ...stored } = (await api("GET", item)).body.result;
  expect(stored.minTLS).toBe("1.3");
});
