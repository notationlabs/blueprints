import { test, expect } from "vitest";
import {
  createCustomDomain,
  deleteCustomDomain,
  getCustomDomain,
  listCustomDomains,
  updateCustomDomain,
} from "../../../../blueprints/cloudflare/r2/custom-domain.ts";
import { accountId, bucketName, domainName, failure, zoneId } from "./helpers";

const noSuchBucket = {
  status: 404,
  body: {
    success: false,
    errors: [{ code: 10006, message: "The specified bucket does not exist." }],
    messages: [],
    result: null,
  },
};

test("every custom domain call on a bucket that doesn't exist is refused with 404 and code 10006", async () => {
  const bucket = {
    account_id: accountId,
    bucket_name: bucketName("cdom-none"),
  };
  const domain = domainName("none");

  expect(await failure(listCustomDomains(bucket))).toEqual(noSuchBucket);
  expect(
    await failure(
      createCustomDomain({ ...bucket, domain, zoneId, enabled: true }),
    ),
  ).toEqual(noSuchBucket);
  expect(await failure(getCustomDomain({ ...bucket, domain }))).toEqual(
    noSuchBucket,
  );
  expect(
    await failure(updateCustomDomain({ ...bucket, domain, enabled: false })),
  ).toEqual(noSuchBucket);
  expect(await failure(deleteCustomDomain({ ...bucket, domain }))).toEqual(
    noSuchBucket,
  );
});
