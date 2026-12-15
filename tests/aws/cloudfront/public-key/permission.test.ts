import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { clientAllowing } from "../permissions.ts";
import { failure, keyConfig } from "./helpers.ts";

const denied = clientAllowing();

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
