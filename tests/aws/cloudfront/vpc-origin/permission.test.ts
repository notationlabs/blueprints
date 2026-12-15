import { test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
  type CreateVpcOriginInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { clientAllowing } from "../permissions.ts";
import { accountId, failure, networkRegion, unthrottled } from "./helpers.ts";

test("CreateVpcOrigin needs ec2:DescribeInstances to look up an instance ARN", async () => {
  const actions = ["cloudfront:CreateVpcOrigin"];
  const withoutLookup = clientAllowing(actions);
  const withLookup = clientAllowing([...actions, "ec2:DescribeInstances"]);
  const input: CreateVpcOriginInput = {
    VpcOriginEndpointConfig: {
      Name: name("vpc-perm"),
      Arn: `arn:aws:ec2:${networkRegion}:${await accountId()}:instance/i-01234567`,
      HTTPPort: 80,
      HTTPSPort: 443,
      OriginProtocolPolicy: "http-only",
    },
  };
  const refused = (caller: typeof withLookup) =>
    failure(unthrottled(() => caller.createVpcOrigin(input)));
  expectError(await refused(withoutLookup), AwsPermissionError, {
    kind: "permission",
    code: "AccessDenied",
    status: 403,
    message: "Access Denied.",
  });
  expectError(await refused(withLookup), AwsInvalidInputError, {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
    message:
      "The parameter VpcOriginEndpointConfig Arn InvalidInstanceID.NotFound.",
  });
});
