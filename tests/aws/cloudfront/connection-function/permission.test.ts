import { expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { region } from "../helpers.ts";
import { ALLOW, CONNECTION, bytes, config, failure } from "./helpers.ts";

// The default user of the test account, which has no CloudFront permissions.
const denied = new CloudFront({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

test("each connection function call made with credentials that CloudFront doesn't allow is refused with AccessDenied 403", async () => {
  const Id = "cf_3NQWBx3z08q0kEnKVvMHCYT2rC1";
  const IfMatch = "ETVPDKIKX0DER";
  const body = {
    ConnectionFunctionConfig: config(),
    ConnectionFunctionCode: bytes(ALLOW),
  };
  for (const [action, call] of [
    [
      "CreateConnectionFunction",
      () => denied.createConnectionFunction({ Name: "bp-denied", ...body }),
    ],
    [
      "DescribeConnectionFunction",
      () => denied.describeConnectionFunction({ Identifier: Id }),
    ],
    [
      "GetConnectionFunction",
      () => denied.getConnectionFunction({ Identifier: Id }),
    ],
    [
      "UpdateConnectionFunction",
      () => denied.updateConnectionFunction({ Id, IfMatch, ...body }),
    ],
    [
      "DeleteConnectionFunction",
      () => denied.deleteConnectionFunction({ Id, IfMatch }),
    ],
    [
      "PublishConnectionFunction",
      () => denied.publishConnectionFunction({ Id, IfMatch }),
    ],
    [
      "TestConnectionFunction",
      () =>
        denied.testConnectionFunction({
          Id,
          IfMatch,
          ConnectionObject: CONNECTION,
        }),
    ],
    ["ListConnectionFunctions", () => denied.listConnectionFunctions({})],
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
