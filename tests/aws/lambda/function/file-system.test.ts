import { setTimeout as sleep } from "node:timers/promises";
import { AssumeRoleCommand, STSClient } from "@aws-sdk/client-sts";
import { afterAll, expect, test } from "vitest";
import {
  AwsError,
  AwsPermissionError,
  type CreateFunctionInput,
  Lambda,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import { destroyRole, iam, roleName } from "../../iam/helpers.ts";
import {
  failure,
  functions,
  HANDLER,
  name,
  nodeZip,
  region,
  roles,
  RUNTIME,
} from "../helpers.ts";
import { identity } from "./helpers-resources.ts";

const role = roles();
const createFunction = functions();
const callers: string[] = [];
afterAll(async () => {
  for (const RoleName of callers) await destroyRole(RoleName);
});

// The test runner may have EFS access. Give the caller only the permissions
// needed to submit this function with its execution role.
async function restrictedCaller(role: string, functionName: string) {
  const { account, arn: caller } = await identity();
  const RoleName = roleName("efs-caller");
  await iam.createRole({
    RoleName,
    AssumeRolePolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: caller },
          Action: "sts:AssumeRole",
        },
      ],
    }),
  });
  callers.push(RoleName);
  await iam.putRolePolicy({
    RoleName,
    PolicyName: "bp-allowed",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Action: "lambda:CreateFunction",
          Resource: `arn:aws:lambda:${region}:${account}:function:${functionName}`,
        },
        { Effect: "Allow", Action: "iam:PassRole", Resource: role },
      ],
    }),
  });
  const sts = new STSClient({ region });
  // A new role takes a few seconds to become assumable.
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials, AssumedRoleUser } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${RoleName}`,
          RoleSessionName: "bp-efs",
        }),
      );
      const client = new Lambda({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
      return { client, arn: AssumedRoleUser!.Arn! };
    } catch (error) {
      if (
        !(error instanceof Error && error.name === "AccessDenied") ||
        Date.now() - started > 60_000
      )
        throw error;
      await sleep(3000);
    }
  }
}

// Lambda resolves the access point with the caller's permissions before it
// checks that the function has a VpcConfig, so a caller that may not call
// elasticfilesystem:DescribeMountTargets is refused for that, and the
// VpcConfig refusal isn't reached.
test("CreateFunction with FileSystemConfigs and no VpcConfig, by a caller that may not describe EFS mount targets, is refused with AccessDeniedException (403)", async () => {
  const { account } = await identity();
  const accessPoint = `arn:aws:elasticfilesystem:${region}:${account}:access-point/fsap-0123456789abcdef0`;
  const Role = await role("efs");
  const FunctionName = name("efs");
  const { client, arn: caller } = await restrictedCaller(Role, FunctionName);
  // Deletes the function if Lambda creates it.
  createFunction.track(FunctionName);
  const input: CreateFunctionInput = {
    FunctionName,
    Role,
    Runtime: RUNTIME,
    Handler: HANDLER,
    Code: { ZipFile: nodeZip() },
    FileSystemConfigs: [{ Arn: accessPoint, LocalMountPath: "/mnt/efs" }],
  };
  // Until IAM propagates the new roles, Lambda refuses the call for the
  // caller's own permissions or the execution role instead.
  let error: AwsError;
  for (let attempt = 0; ; attempt++) {
    error = await failure(client.createFunction(input));
    if (error.message.includes("EFS DescribeMountTargets") || attempt >= 20)
      break;
    await sleep(3000);
  }
  expect(error.message).toContain(caller);
  expectError(error, AwsPermissionError, {
    kind: "permission",
    code: "AccessDeniedException",
    status: 403,
    message: `Lambda must be able to resolve access point {access_point} details. Please ensure the caller has permissions to call the EFS DescribeMountTargets API. EFS Exception: AccessDeniedException EFS Message: {message}`,
  });
});
