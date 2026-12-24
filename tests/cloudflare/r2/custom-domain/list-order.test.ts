import { test, expect, afterAll } from "vitest";
import { call } from "../../../../blueprints/cloudflare/transport.ts";
import type { ListCustomDomainsOutput } from "../../../../blueprints/cloudflare/r2.ts";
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
    await r2.createCustomDomain({ ...input, domain, zoneId, enabled: true });
  }

  // A domain's status can change between two calls, so each answer is compared
  // by its shape and its list of domain names.
  type Answer = { result: ListCustomDomainsOutput };
  const namesAndShape = (answer: Answer) => ({
    keys: Object.keys(answer).sort(),
    resultKeys: Object.keys(answer.result),
    domains: answer.result.domains.map((d) => d.domain),
  });
  const expected = {
    keys: ["errors", "messages", "result", "success"],
    resultKeys: ["domains"],
    domains,
  };

  const list = await r2.listCustomDomains(input);
  expect(Object.keys(list)).toEqual(["domains"]);
  expect(list.domains.map((d) => d.domain)).toEqual(domains);
  // Cloudflare's answer has no `result_info`, so the method returns `result`.
  const name =
    "GET /accounts/{account_id}/r2/buckets/{bucket_name}/domains/custom";
  expect(namesAndShape(await call<Answer>(name, { path: input }))).toEqual(
    expected,
  );

  // The call has no paging parameters, so the types refuse them.
  const paged = await call<Answer>(name, {
    path: input,
    query: { per_page: 1, page: 2, cursor: "x" },
  });
  expect(namesAndShape(paged)).toEqual(expected);
});
