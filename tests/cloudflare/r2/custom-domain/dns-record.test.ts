import { test, expect, afterAll } from "vitest";
import { deleteBucket } from "../../../../blueprints/cloudflare/r2/bucket.ts";
import {
  createCustomDomain,
  deleteCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  authoritativeResolver,
  deleteBucketAndDomains,
  domainName,
  lookup,
  makeBucket,
  pollUntil,
  zoneId,
  type Lookup,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

// The answers appeared and went away within 4 s in the runs seen, so 30 s
// leaves a wide margin.
const boundSeconds = 30;

async function attach(bucket: string, domain: string) {
  await createCustomDomain({
    account_id: accountId,
    bucket_name: bucket,
    domain,
    zoneId,
    enabled: true,
  });
}

// The name answers with IPv4 and IPv6 addresses, not with a CNAME.
function expectAddresses(answer: Lookup) {
  expect(answer.state).toBe("records");
  expect(answer.a.length).toBeGreaterThan(0);
  expect(answer.aaaa.length).toBeGreaterThan(0);
  expect(answer.cname).toEqual([]);
}

test("within 30 s, an attach adds A and AAAA answers for the domain, and a DELETE of the domain removes them", async () => {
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
  expectAddresses(added.last);
  expect(added.seconds).toBeLessThan(boundSeconds);

  await deleteCustomDomain({
    account_id: accountId,
    bucket_name: bucket,
    domain,
  });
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
  expect(removed.seconds).toBeLessThan(boundSeconds);
});

test("within 30 s, a delete of the bucket while the domain is attached removes the domain's A and AAAA answers", async () => {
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
  expectAddresses(added.last);
  expect(added.seconds).toBeLessThan(boundSeconds);

  await deleteBucket({ account_id: accountId, bucket_name: bucket });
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
  expect(removed.seconds).toBeLessThan(boundSeconds);
});
