import { test, expect } from "vitest";
import {
  CloudflareInvalidInputError,
  CloudflareNotFoundError,
} from "../../../../blueprints/cloudflare/transport.ts";
import { expectError } from "../../../helpers.ts";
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

test("creating a custom domain on a bucket that doesn't exist is refused with 404 and code 10006", async () => {
  // The create names the bucket that the domain is attached to, so a missing
  // bucket is a value in the request rather than a missing custom domain.
  expectError(
    await failure(
      r2.createCustomDomain({
        account_id: accountId,
        bucket_name: bucketName("cdom-none"),
        domain: domainName("none"),
        zoneId,
        enabled: true,
      }),
    ),
    CloudflareInvalidInputError,
    { ...noSuchBucket, kind: "invalid input" },
  );
});

test("reading, listing, updating and deleting the custom domains of a bucket that doesn't exist are refused with 404 and code 10006", async () => {
  const bucket = {
    account_id: accountId,
    bucket_name: bucketName("cdom-none"),
  };
  const domain = domainName("none");

  expectError(
    await failure(r2.listCustomDomains(bucket)),
    CloudflareNotFoundError,
    noSuchBucket,
  );
  expectError(
    await failure(r2.getCustomDomain({ ...bucket, domain })),
    CloudflareNotFoundError,
    noSuchBucket,
  );
  expectError(
    await failure(r2.updateCustomDomain({ ...bucket, domain, enabled: false })),
    CloudflareNotFoundError,
    noSuchBucket,
  );
  expectError(
    await failure(r2.deleteCustomDomain({ ...bucket, domain })),
    CloudflareNotFoundError,
    noSuchBucket,
  );
});
