import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import { CloudWatchLogs as AwsCloudWatchLogs } from "@aws-sdk/client-cloudwatch-logs";
import { matchError } from "@notation/blueprints-core";
import { CloudWatchLogs } from "../../../../blueprints/aws/logs.ts";
import {
  CreateRoleCommand,
  DeleteRoleCommand,
  IAMClient,
} from "@aws-sdk/client-iam";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  region,
} from "./helpers.ts";

const iam = new IAMClient({ region });
const sts = new STSClient({ region });
const roleName = `bp-log-group-denied-${randomBytes(4).toString("hex")}`;
const sessionName = "bp-denied";
let roleCreated = false;
let account: string;
let denied: CloudWatchLogs;

const names: string[] = [];

beforeAll(async () => {
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  account = caller.Account!;
  // The trust policy names the test user itself. Trusting the account root
  // is not enough: the test user has no identity policy allowing sts:AssumeRole.
  await iam.send(
    new CreateRoleCommand({
      RoleName: roleName,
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
    }),
  );
  roleCreated = true;
  // A new role takes a few seconds to become assumable.
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${roleName}`,
          RoleSessionName: sessionName,
        }),
      );
      denied = new CloudWatchLogs({
        client: new AwsCloudWatchLogs({
          region,
          credentials: {
            accessKeyId: Credentials!.AccessKeyId!,
            secretAccessKey: Credentials!.SecretAccessKey!,
            sessionToken: Credentials!.SessionToken!,
          },
        }),
      });
      return;
    } catch (error: any) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(3000);
    }
  }
}, 90_000);

afterAll(async () => {
  for (const name of names) await destroy(name);
  if (roleCreated)
    await iam.send(new DeleteRoleCommand({ RoleName: roleName }));
});

const accessDenied = {
  kind: "permission",
  code: "AccessDeniedException",
  status: 400,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource_arn} because no identity-based policy allows the {action} action",
  callMayHaveApplied: false,
};

test("a principal with no logs permissions is refused CreateLogGroup with AccessDeniedException (400), and no group is made", async () => {
  const name = groupName("denied-create");
  names.push(name);
  const error = await failure(denied.createLogGroup({ logGroupName: name }));
  expect(matchError(error, denied.createLogGroup)).toEqual(accessDenied);
  // The template doesn't say which principal, action and resource the
  // message names.
  expect(error.message).toBe(
    `User: arn:aws:sts::${account}:assumed-role/${roleName}/${sessionName} is not authorized to perform: ` +
      `logs:CreateLogGroup on resource: arn:aws:logs:${region}:${account}:log-group:${name} ` +
      `because no identity-based policy allows the logs:CreateLogGroup action`,
  );
  expect(await read(name)).toBeUndefined();
});

test("a principal with no logs permissions is refused DescribeLogGroups with AccessDeniedException (400)", async () => {
  const error = await failure(denied.describeLogGroups({}));
  expect(matchError(error, denied.describeLogGroups)).toEqual(accessDenied);
  expect(error.message).toBe(
    `User: arn:aws:sts::${account}:assumed-role/${roleName}/${sessionName} is not authorized to perform: ` +
      `logs:DescribeLogGroups on resource: arn:aws:logs:${region}:${account}:log-group::log-stream: ` +
      `because no identity-based policy allows the logs:DescribeLogGroups action`,
  );
});

test("a made-up access key is refused with UnrecognizedClientException (400)", async () => {
  const unknown = new CloudWatchLogs({
    client: new AwsCloudWatchLogs({
      region,
      credentials: {
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      },
    }),
  });
  expect(
    matchError(
      await failure(unknown.describeLogGroups({})),
      unknown.describeLogGroups,
    ),
  ).toEqual({
    kind: "permission",
    code: "UnrecognizedClientException",
    status: 400,
    message: "The security token included in the request is invalid.",
  });
});
