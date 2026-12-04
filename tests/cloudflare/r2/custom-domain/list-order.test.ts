import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import {
  createCustomDomain,
  listCustomDomains,
  type ListCustomDomainsOutput,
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

test("the list returns every domain in one page in the order they were attached, and ignores paging parameters", async () => {
  const bucket = await makeBucket("cd-list");
  buckets.push(bucket);
  const input = { account_id: accountId, bucket_name: bucket };
  // Attached out of alphabetical order, so that a sorted list would differ.
  const domains = [domainName("lc"), domainName("la"), domainName("lb")];
  for (const domain of domains) {
    await createCustomDomain({ ...input, domain, zoneId, enabled: true });
  }

  // A domain's status can change between two calls, so each answer is compared
  // by its shape and its list of domain names.
  const namesAndShape = (answer: ListCustomDomainsOutput) => ({
    keys: Object.keys(answer).sort(),
    resultKeys: Object.keys(answer.result),
    domains: answer.result.domains.map((d) => d.domain),
  });
  const expected = {
    keys: ["errors", "messages", "result", "success"],
    resultKeys: ["domains"],
    domains,
  };

  expect(namesAndShape(await listCustomDomains(input))).toEqual(expected);

  // The call has no paging parameters, so the types refuse them.
  const paged = await call<ListCustomDomainsOutput>(
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom",
    { path: input, query: { per_page: 1, page: 2, cursor: "x" } },
  );
  expect(namesAndShape(paged)).toEqual(expected);
});
