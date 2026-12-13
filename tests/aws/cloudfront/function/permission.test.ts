import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { code, event, failure, functionInput } from "./helpers.ts";

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

test("each function call made with credentials that CloudFront doesn't allow is refused with AccessDenied 403 that names the call's action", async () => {
  const Name = "bp-denied";
  const IfMatch = "ETVPDKIKX0DER";
  const FunctionConfig = { Comment: "", Runtime: "cloudfront-js-2.0" } as const;
  for (const [action, call] of [
    ["CreateFunction", () => denied.createFunction(functionInput({ Name }))],
    ["DescribeFunction", () => denied.describeFunction({ Name })],
    ["GetFunction", () => denied.getFunction({ Name })],
    [
      "UpdateFunction",
      () =>
        denied.updateFunction({
          Name,
          IfMatch,
          FunctionConfig,
          FunctionCode: code(),
        }),
    ],
    ["DeleteFunction", () => denied.deleteFunction({ Name, IfMatch })],
    ["PublishFunction", () => denied.publishFunction({ Name, IfMatch })],
    [
      "TestFunction",
      () => denied.testFunction({ Name, IfMatch, EventObject: event }),
    ],
    ["ListFunctions", () => denied.listFunctions({})],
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
