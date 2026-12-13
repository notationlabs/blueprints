import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { configOf, failure } from "./helpers.ts";

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

test("a caller without CloudFront permissions is refused each call with AccessDenied", async () => {
  const Id = "C2VQ9N45P0L70T";
  const IfMatch = "E23ZP02F085DFQ";
  const FieldLevelEncryptionConfig = configOf("P2VQ9N45P0L70T");
  for (const [action, call] of [
    [
      "CreateFieldLevelEncryptionConfig",
      () =>
        denied.createFieldLevelEncryptionConfig({ FieldLevelEncryptionConfig }),
    ],
    ["GetFieldLevelEncryption", () => denied.getFieldLevelEncryption({ Id })],
    [
      "GetFieldLevelEncryptionConfig",
      () => denied.getFieldLevelEncryptionConfig({ Id }),
    ],
    [
      "UpdateFieldLevelEncryptionConfig",
      () =>
        denied.updateFieldLevelEncryptionConfig({
          Id,
          IfMatch,
          FieldLevelEncryptionConfig: FieldLevelEncryptionConfig as never,
        }),
    ],
    [
      "DeleteFieldLevelEncryptionConfig",
      () => denied.deleteFieldLevelEncryptionConfig({ Id, IfMatch }),
    ],
    [
      "ListFieldLevelEncryptionConfigs",
      () => denied.listFieldLevelEncryptionConfigs({}),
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
