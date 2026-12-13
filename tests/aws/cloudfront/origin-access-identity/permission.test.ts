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
    CreateCloudFrontOriginAccessIdentity: () =>
      denied.createCloudFrontOriginAccessIdentity({
        CloudFrontOriginAccessIdentityConfig: config(),
      }),
    GetCloudFrontOriginAccessIdentity: () =>
      denied.getCloudFrontOriginAccessIdentity({ Id }),
    GetCloudFrontOriginAccessIdentityConfig: () =>
      denied.getCloudFrontOriginAccessIdentityConfig({ Id }),
    UpdateCloudFrontOriginAccessIdentity: () =>
      denied.updateCloudFrontOriginAccessIdentity({
        Id,
        IfMatch,
        CloudFrontOriginAccessIdentityConfig: config(),
      }),
    DeleteCloudFrontOriginAccessIdentity: () =>
      denied.deleteCloudFrontOriginAccessIdentity({ Id, IfMatch }),
    ListCloudFrontOriginAccessIdentities: () =>
      denied.listCloudFrontOriginAccessIdentities({}),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call);
    expectError(error, AwsPermissionError, entries.denied);
    // The list's message names no resource.
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action} `,
    );
  }
});
