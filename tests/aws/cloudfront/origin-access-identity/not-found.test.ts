import { test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  missingId,
  oais,
} from "./helpers.ts";

const oai = oais();

test("GetCloudFrontOriginAccessIdentity, GetCloudFrontOriginAccessIdentityConfig, UpdateCloudFrontOriginAccessIdentity and DeleteCloudFrontOriginAccessIdentity of an Id that no identity has are refused with NoSuchCloudFrontOriginAccessIdentity", async () => {
  // A real ETag, so that the If-Match check can't refuse the request first.
  const { ETag } = await oai();
  const Id = missingId;
  for (const call of [
    () => cloudfront.getCloudFrontOriginAccessIdentity({ Id }),
    () => cloudfront.getCloudFrontOriginAccessIdentityConfig({ Id }),
    () =>
      cloudfront.updateCloudFrontOriginAccessIdentity({
        Id,
        IfMatch: ETag,
        CloudFrontOriginAccessIdentityConfig: config(),
      }),
    () =>
      cloudfront.deleteCloudFrontOriginAccessIdentity({ Id, IfMatch: ETag }),
  ]) {
    expectError(await failure(call), AwsNotFoundError, entries.notFound);
  }
});
