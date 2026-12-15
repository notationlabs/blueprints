import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { clientAllowing } from "../permissions.ts";
import { failure } from "./helpers.ts";

const denied = clientAllowing();

test("each key group call made with credentials that CloudFront doesn't allow is refused with AccessDenied 403", async () => {
  const Id = "cd56da79-cec5-4a4f-9682-7e6cd4cf8940";
  const KeyGroupConfig = { Name: "bp-denied", Items: ["K2VQ9N45P0L70T"] };
  for (const [action, call] of [
    ["CreateKeyGroup", () => denied.createKeyGroup({ KeyGroupConfig })],
    ["GetKeyGroup", () => denied.getKeyGroup({ Id })],
    ["GetKeyGroupConfig", () => denied.getKeyGroupConfig({ Id })],
    [
      "UpdateKeyGroup",
      () =>
        denied.updateKeyGroup({
          Id,
          IfMatch: "E23ZP02F085DFQ",
          KeyGroupConfig,
        }),
    ],
    [
      "DeleteKeyGroup",
      () => denied.deleteKeyGroup({ Id, IfMatch: "E23ZP02F085DFQ" }),
    ],
    ["ListKeyGroups", () => denied.listKeyGroups({})],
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
