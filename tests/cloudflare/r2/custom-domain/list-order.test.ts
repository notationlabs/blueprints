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

test("the list returns every domain in one page in the order they were attached, and ignores paging parameters", async () => {
  const bucket = await makeBucket("cd-list");
  buckets.push(bucket);
  const path = `/${bucket}/domains/custom`;
  // Attached out of alphabetical order, so that a sorted list would differ.
  const domains = [domainName("lc"), domainName("la"), domainName("lb")];
  for (const domain of domains) {
    const res = await api("POST", path, {
      body: { domain, zoneId, enabled: true },
    });
    expect(res.status).toBe(200);
  }

  const list = await api("GET", path);
  expect(list.status).toBe(200);
  expect(Object.keys(list.body).sort()).toEqual([
    "errors",
    "messages",
    "result",
    "success",
  ]);
  expect(Object.keys(list.body.result)).toEqual(["domains"]);
  expect(list.body.result.domains.map((d: any) => d.domain)).toEqual(domains);

  const paged = await api("GET", `${path}?per_page=1&page=2&cursor=x`);
  expect(paged.body).toEqual(list.body);
});
