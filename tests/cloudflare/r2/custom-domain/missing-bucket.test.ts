import { test, expect } from "vitest";
import { matchError } from "@notation/blueprints-core";
import {
  accountId,
  bucketName,
  domainName,
  failure,
  r2,
  zoneId,
} from "./helpers";

const noSuchBucket = {
  kind: "not found",
  code: "10006",
  status: 404,
  message: "The specified bucket does not exist.",
};

test("every custom domain call on a bucket that doesn't exist is refused with 404 and code 10006", async () => {
  const bucket = {
    account_id: accountId,
    bucket_name: bucketName("cdom-none"),
  };
  const domain = domainName("none");

  expect(
    matchError(
      await failure(r2.listCustomDomains(bucket)),
      r2.listCustomDomains,
    ),
  ).toEqual(noSuchBucket);
  expect(
    matchError(
      await failure(
        r2.createCustomDomain({ ...bucket, domain, zoneId, enabled: true }),
      ),
      r2.createCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(
    matchError(
      await failure(r2.getCustomDomain({ ...bucket, domain })),
      r2.getCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(
    matchError(
      await failure(
        r2.updateCustomDomain({ ...bucket, domain, enabled: false }),
      ),
      r2.updateCustomDomain,
    ),
  ).toEqual(noSuchBucket);
  expect(
    matchError(
      await failure(r2.deleteCustomDomain({ ...bucket, domain })),
      r2.deleteCustomDomain,
    ),
  ).toEqual(noSuchBucket);
});
