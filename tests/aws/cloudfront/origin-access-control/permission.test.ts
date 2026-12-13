import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { config, entries, failure, missingId } from "./helpers.ts";

// The default user in .env has no CloudFront permissions.
const denied = new CloudFront({ region });

test("each call of a user without CloudFront permissions is refused with AccessDenied that names the action", async () => {
  const Id = missingId;
  const IfMatch = "E3UN6WX5RRO2AG";
  const calls = {
    CreateOriginAccessControl: () =>
      denied.createOriginAccessControl({ OriginAccessControlConfig: config() }),
    GetOriginAccessControl: () => denied.getOriginAccessControl({ Id }),
    GetOriginAccessControlConfig: () =>
      denied.getOriginAccessControlConfig({ Id }),
    UpdateOriginAccessControl: () =>
      denied.updateOriginAccessControl({
        Id,
        IfMatch,
        OriginAccessControlConfig: config(),
      }),
    DeleteOriginAccessControl: () =>
      denied.deleteOriginAccessControl({ Id, IfMatch }),
    ListOriginAccessControls: () => denied.listOriginAccessControls({}),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call);
    expectError(error, AwsPermissionError, entries.denied);
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action} on resource: `,
    );
  }
});
