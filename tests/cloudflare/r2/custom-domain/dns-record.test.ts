import { test, expect, afterAll } from "vitest";
import {
  api,
  authoritativeResolver,
  deleteBucketAndDomains,
  domainName,
  lookup,
  makeBucket,
  pollUntil,
  zoneId,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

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
