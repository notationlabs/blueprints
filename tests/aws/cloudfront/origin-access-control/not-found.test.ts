import { test } from "vitest";
import { AwsNotFoundError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  config,
  entries,
  failure,
  missingId,
  oacs,
} from "./helpers.ts";

const oac = oacs();

test("GetOriginAccessControl, GetOriginAccessControlConfig, UpdateOriginAccessControl and DeleteOriginAccessControl of an Id that no origin access control has are refused with NoSuchOriginAccessControl", async () => {
  // A real ETag, so that the If-Match check can't refuse the request first.
  const { ETag } = await oac();
  const Id = missingId;
  for (const call of [
    () => cloudfront.getOriginAccessControl({ Id }),
    () => cloudfront.getOriginAccessControlConfig({ Id }),
    () =>
      cloudfront.updateOriginAccessControl({
        Id,
        IfMatch: ETag,
        OriginAccessControlConfig: config(),
      }),
    () => cloudfront.deleteOriginAccessControl({ Id, IfMatch: ETag }),
  ]) {
    expectError(await failure(call), AwsNotFoundError, entries.notFound);
  }
});
