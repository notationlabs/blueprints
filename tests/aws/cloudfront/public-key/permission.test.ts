import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { failure, keyConfig } from "./helpers.ts";

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

test("each public key call made with credentials that CloudFront doesn't allow is refused with AccessDenied 403", async () => {
  const Id = "K2VQ9N45P0L70T";
  const PublicKeyConfig = keyConfig();
  for (const [action, call] of [
    ["CreatePublicKey", () => denied.createPublicKey({ PublicKeyConfig })],
    ["GetPublicKey", () => denied.getPublicKey({ Id })],
    ["GetPublicKeyConfig", () => denied.getPublicKeyConfig({ Id })],
    [
      "UpdatePublicKey",
      () =>
        denied.updatePublicKey({
          Id,
          IfMatch: "E23ZP02F085DFQ",
          PublicKeyConfig,
        }),
    ],
    [
      "DeletePublicKey",
      () => denied.deletePublicKey({ Id, IfMatch: "E23ZP02F085DFQ" }),
    ],
    ["ListPublicKeys", () => denied.listPublicKeys({})],
  ] as const) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, {
      kind: "permission",
      code: "AccessDenied",
      status: 403,
    });
    expect(error.message).toContain(`cloudfront:${action}`);
  }
});
