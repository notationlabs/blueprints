import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { failure, profileConfig } from "./helpers.ts";

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

test("a caller without CloudFront permissions is refused each call with AccessDenied", async () => {
  const Id = "P2VQ9N45P0L70T";
  const FieldLevelEncryptionProfileConfig = profileConfig("K2VQ9N45P0L70T");
  for (const [action, call] of [
    [
      "CreateFieldLevelEncryptionProfile",
      () =>
        denied.createFieldLevelEncryptionProfile({
          FieldLevelEncryptionProfileConfig,
        }),
    ],
    [
      "GetFieldLevelEncryptionProfile",
      () => denied.getFieldLevelEncryptionProfile({ Id }),
    ],
    [
      "GetFieldLevelEncryptionProfileConfig",
      () => denied.getFieldLevelEncryptionProfileConfig({ Id }),
    ],
    [
      "UpdateFieldLevelEncryptionProfile",
      () =>
        denied.updateFieldLevelEncryptionProfile({
          Id,
          IfMatch: "E23ZP02F085DFQ",
          FieldLevelEncryptionProfileConfig,
        }),
    ],
    [
      "DeleteFieldLevelEncryptionProfile",
      () =>
        denied.deleteFieldLevelEncryptionProfile({
          Id,
          IfMatch: "E23ZP02F085DFQ",
        }),
    ],
    [
      "ListFieldLevelEncryptionProfiles",
      () => denied.listFieldLevelEncryptionProfiles({}),
    ],
  ] as const) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
    });
    expect(error.message).toContain(
      `not authorized to perform: cloudfront:${action}`,
    );
  }
});
