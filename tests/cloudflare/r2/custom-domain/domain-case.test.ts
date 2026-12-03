import { test, expect, afterAll } from "vitest";
import {
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomain,
  listCustomDomains,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  zoneId,
  zoneName,
} from "./helpers";

const buckets: string[] = [];

afterAll(async () => {
  for (const name of buckets) {
    await deleteBucketAndDomains(name);
  }
});

const notFound = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10053, message: "Domain not found." }],
    messages: [],
    result: null,
  },
};

test("a domain with uppercase letters is refused with a zone id error", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };
  const invalidZone = {
    status: 400,
    body: {
      success: false,
      errors: [{ code: 10051, message: "The specified zone id is not valid." }],
      messages: [],
      result: null,
    },
  };

  const upperLabel = domainName("case").replace("bp-case", "BP-Case");
  expect(
    await failure(
      createCustomDomain({ ...on, domain: upperLabel, zoneId, enabled: true }),
    ),
  ).toEqual(invalidZone);

  const upperZone = domainName("case").replace(
    zoneName,
    zoneName.toUpperCase(),
  );
  expect(
    await failure(
      createCustomDomain({ ...on, domain: upperZone, zoneId, enabled: true }),
    ),
  ).toEqual(invalidZone);

  expect((await listCustomDomains(on)).result).toEqual({ domains: [] });
});

test("an attached domain can't be read in another case, but PUT and DELETE in another case answer 200 without touching it", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };
  const domain = domainName("case");
  const upper = domain.toUpperCase();

  await createCustomDomain({ ...on, domain, zoneId, enabled: true });

  expect(await failure(getCustomDomain({ ...on, domain: upper }))).toEqual(
    notFound,
  );

  // The PUT echoes the name as sent and reports success, but the stored
  // domain stays enabled.
  expect(
    await updateCustomDomain({ ...on, domain: upper, enabled: false }),
  ).toEqual(ok({ domain: upper, enabled: false }));
  const afterPut = await getCustomDomain({ ...on, domain });
  expect(afterPut.result.enabled).toBe(true);

  expect(await deleteCustomDomain({ ...on, domain: upper })).toEqual(
    ok({ domain: upper }),
  );
  const afterDelete = await getCustomDomain({ ...on, domain });
  expect(afterDelete.result.domain).toBe(domain);
});
