import { test, expect, afterAll } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  accountId,
  deleteBucketAndDomains,
  domainName,
  failure,
  makeBucket,
  ok,
  r2,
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
  kind: "not found",
  code: "10053",
  status: 404,
  message: "Domain not found.",
};

// The error of GET's blueprint that the call failed with.
const getError = async (promise: Promise<unknown>) =>
  matchError(await failure(promise), r2.getCustomDomain);

test("a domain with uppercase letters is refused with a zone id error", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };
  const invalidZone = {
    kind: "invalid input",
    code: "10051",
    status: 400,
    message: "The specified zone id is not valid.",
    callMayHaveApplied: false,
  };
  const createError = async (promise: Promise<unknown>) =>
    matchError(await failure(promise), r2.createCustomDomain);

  const upperLabel = domainName("case").replace("bp-case", "BP-Case");
  expect(
    await createError(
      r2.createCustomDomain({
        ...on,
        domain: upperLabel,
        zoneId,
        enabled: true,
      }),
    ),
  ).toEqual(invalidZone);

  const upperZone = domainName("case").replace(
    zoneName,
    zoneName.toUpperCase(),
  );
  expect(
    await createError(
      r2.createCustomDomain({
        ...on,
        domain: upperZone,
        zoneId,
        enabled: true,
      }),
    ),
  ).toEqual(invalidZone);

  expect((await r2.listCustomDomains(on)).result).toEqual({ domains: [] });
});

test("an attached domain can't be read in another case, but PUT and DELETE in another case answer 200 without touching it", async () => {
  const bucket = await makeBucket("cd-case");
  buckets.push(bucket);
  const on = { account_id: accountId, bucket_name: bucket };
  const domain = domainName("case");
  const upper = domain.toUpperCase();

  await r2.createCustomDomain({ ...on, domain, zoneId, enabled: true });

  expect(await getError(r2.getCustomDomain({ ...on, domain: upper }))).toEqual(
    notFound,
  );

  // The PUT echoes the name as sent and reports success, but the stored
  // domain stays enabled.
  expect(
    await r2.updateCustomDomain({ ...on, domain: upper, enabled: false }),
  ).toEqual(ok({ domain: upper, enabled: false }));
  const afterPut = await r2.getCustomDomain({ ...on, domain });
  expect(afterPut.result.enabled).toBe(true);

  expect(await r2.deleteCustomDomain({ ...on, domain: upper })).toEqual(
    ok({ domain: upper }),
  );
  const afterDelete = await r2.getCustomDomain({ ...on, domain });
  expect(afterDelete.result.domain).toBe(domain);
});
