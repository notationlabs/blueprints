import { test, expect } from "vitest";
import { CloudflareNotFoundError } from "../../../../blueprints/cloudflare/transport.ts";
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

test("every custom domain call on a bucket that doesn't exist is refused with 404 and code 10006", async () => {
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
    await failure(
      r2.createCustomDomain({ ...bucket, domain, zoneId, enabled: true }),
    ),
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
