import { afterAll, expect, test } from "vitest";
import { expectLeftOut } from "../../../helpers.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  makeBucket,
  r2,
  zoneId,
} from "./helpers";

const buckets: string[] = [];
afterAll(async () => {
  for (const name of buckets) await deleteBucketAndDomains(name);
});

test("the POST, the GET, the list, the PUT and the DELETE of a custom domain answer without the account_id, the bucket_name and the jurisdiction", async () => {
  const bucket = await makeBucket("never-returned");
  buckets.push(bucket);
  const sent = {
    account_id: accountId,
    bucket_name: bucket,
    "cf-r2-jurisdiction": "default" as const,
  };
  const domain = domainName("never-returned");
  const created = await r2.createCustomDomain({
    ...sent,
    domain,
    zoneId,
    enabled: true,
  });
  const key = { ...sent, domain };
  const listed = await r2.listCustomDomains(sent);
  expect(listed.domains).toHaveLength(1);
  expectLeftOut(
    {
      createCustomDomain: created,
      getCustomDomain: await r2.getCustomDomain(key),
      listCustomDomains: listed,
      updateCustomDomain: await r2.updateCustomDomain({
        ...key,
        minTLS: "1.2",
      }),
      deleteCustomDomain: await r2.deleteCustomDomain(key),
    },
    { ...sent, jurisdiction: "default" },
  );
});
