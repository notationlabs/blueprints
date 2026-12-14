import { setTimeout as sleep } from "node:timers/promises";
import { IAM } from "@aws-sdk/client-iam";
import { STS } from "@aws-sdk/client-sts";
import { afterAll, expect, test } from "vitest";
import {
  AwsPermissionError,
  CloudFront,
  type CreateRealtimeLogConfigInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, name, region } from "../helpers.ts";
import {
  accountId,
  cloudfront,
  configName,
  configs,
  endpoint,
  failure,
} from "./helpers.ts";

const create = configs();

const denied = {
  kind: "permission",
  code: "AccessDenied",
  status: 403,
};

test("each call made by a user without CloudFront permissions is refused with AccessDenied 403 that names the call's action", async () => {
  // The default user of .env has no CloudFront permissions.
  const plain = new CloudFront({ region });
  const { Name, ARN } = (await create()).RealtimeLogConfig!;
  const EndPoints = await endpoint();
  const calls = {
    CreateRealtimeLogConfig: () =>
      plain.createRealtimeLogConfig({
        Name: configName(),
        SamplingRate: 5,
        Fields: ["timestamp"],
        EndPoints,
      }),
    GetRealtimeLogConfig: () => plain.getRealtimeLogConfig({ Name }),
    UpdateRealtimeLogConfig: () =>
      plain.updateRealtimeLogConfig({ ARN, SamplingRate: 6 }),
    DeleteRealtimeLogConfig: () => plain.deleteRealtimeLogConfig({ ARN }),
    ListRealtimeLogConfigs: () => plain.listRealtimeLogConfigs({}),
  };
  for (const [action, call] of Object.entries(calls)) {
    const error = await failure(call());
    expectError(error, AwsPermissionError, denied);
    expect(error.message).toContain(
      `is not authorized to perform: cloudfront:${action}`,
    );
  }
  const read = await cloudfront.getRealtimeLogConfig({ Name });
  expect(read.RealtimeLogConfig!.SamplingRate).toBe(5);
});

const iam = new IAM({ region, credentials });
const roles: string[] = [];
afterAll(async () => {
  for (const RoleName of roles) {
    try {
      await iam.deleteRolePolicy({ RoleName, PolicyName: "bp-allowed" });
    } catch {}
    await iam.deleteRole({ RoleName });
  }
});

// A client of a session of a new role that the admin user can assume, with
// `actions` allowed on every resource.
async function clientAllowing(actions: string[]) {
  const sts = new STS({ region, credentials });
  const caller = await sts.getCallerIdentity({});
  const RoleName = name("rlc-perm");
  await iam.createRole({
    RoleName,
    AssumeRolePolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: caller.Arn },
          Action: "sts:AssumeRole",
        },
      ],
    }),
  });
  roles.push(RoleName);
  await iam.putRolePolicy({
    RoleName,
    PolicyName: "bp-allowed",
    PolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [{ Effect: "Allow", Action: actions, Resource: "*" }],
    }),
  });
  // A new role takes a few seconds to become assumable.
  for (let attempt = 0; ; attempt++) {
    try {
      const { Credentials } = await sts.assumeRole({
        RoleArn: `arn:aws:iam::${caller.Account}:role/${RoleName}`,
        RoleSessionName: "bp-rlc",
      });
      return new CloudFront({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
    } catch (error) {
      if (attempt > 20) throw error;
      await sleep(3000);
    }
  }
}

test("CreateRealtimeLogConfig and UpdateRealtimeLogConfig need iam:PassRole on the endpoint's role", async () => {
  const actions = [
    "cloudfront:CreateRealtimeLogConfig",
    "cloudfront:UpdateRealtimeLogConfig",
    "cloudfront:GetRealtimeLogConfig",
  ];
  const without = await clientAllowing(actions);
  const withPassRole = await clientAllowing([...actions, "iam:PassRole"]);
  // IAM takes a few seconds to apply a new role's policy to its sessions.
  await sleep(10_000);
  const account = await accountId();
  const role = `arn:aws:iam::${account}:role/bp-rlc-role`;
  const EndPoints = await endpoint();
  const Name = configName();
  create.track(Name);
  const input: CreateRealtimeLogConfigInput = {
    Name,
    SamplingRate: 5,
    Fields: ["timestamp"],
    EndPoints,
  };
  const refusedCreate = await failure(without.createRealtimeLogConfig(input));
  expectError(refusedCreate, AwsPermissionError, denied);
  expect(refusedCreate.message).toContain(`iam:PassRole on resource: ${role}`);
  await withPassRole.createRealtimeLogConfig(input);
  const refusedUpdate = await failure(
    without.updateRealtimeLogConfig({ Name, EndPoints }),
  );
  expectError(refusedUpdate, AwsPermissionError, denied);
  expect(refusedUpdate.message).toContain(`iam:PassRole on resource: ${role}`);
  // An update that leaves EndPoints out doesn't pass the role.
  const updated = await without.updateRealtimeLogConfig({
    Name,
    SamplingRate: 6,
  });
  expect(updated.RealtimeLogConfig!.SamplingRate).toBe(6);
});
