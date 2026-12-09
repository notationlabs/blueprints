import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { failure, functions, region, roles } from "../helpers.ts";
import { identity } from "./helpers-resources.ts";

const role = roles();
const createFunction = functions();

// Lambda resolves the access point with the caller's permissions before it
// checks that the function has a VpcConfig, so a caller that may not call
// elasticfilesystem:DescribeMountTargets, as the tests' user may not, is
// refused for that, and the VpcConfig refusal isn't reached.
test("CreateFunction with FileSystemConfigs and no VpcConfig, by a caller that may not describe EFS mount targets, is refused with AccessDeniedException (403)", async () => {
  const { account, arn: caller } = await identity();
  const accessPoint = `arn:aws:elasticfilesystem:${region}:${account}:access-point/fsap-0123456789abcdef0`;
  const Role = await role("efs");
  const error = await failure(
    createFunction("efs", Role, {
      FileSystemConfigs: [{ Arn: accessPoint, LocalMountPath: "/mnt/efs" }],
    }),
  );
  expect(error.message).toContain(caller);
  expectError(error, AwsPermissionError, {
    kind: "permission",
    code: "AccessDeniedException",
    status: 403,
    message: `Lambda must be able to resolve access point {access_point} details. Please ensure the caller has permissions to call the EFS DescribeMountTargets API. EFS Exception: AccessDeniedException EFS Message: {message}`,
  });
});
