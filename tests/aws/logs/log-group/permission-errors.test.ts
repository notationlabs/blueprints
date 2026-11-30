import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  CloudWatchLogsClient,
  CreateLogGroupCommand,
  DescribeLogGroupsCommand,
} from "@aws-sdk/client-cloudwatch-logs";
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
  caught,
  describe as read,
  destroy,
  groupName,
  region,
} from "./helpers.ts";

const iam = new IAMClient({ region });
const sts = new STSClient({ region });
const roleName = `bp-log-group-denied-${randomBytes(4).toString("hex")}`;
const sessionName = "bp-denied";
let roleCreated = false;
let account: string;
let denied: CloudWatchLogsClient;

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
      denied = new CloudWatchLogsClient({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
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

test("a principal with no logs permissions is refused CreateLogGroup with AccessDeniedException (400), and no group is made", async () => {
  const name = groupName("denied-create");
  names.push(name);
  expect(
    await caught(() =>
      denied.send(new CreateLogGroupCommand({ logGroupName: name })),
    ),
  ).toEqual({
    name: "AccessDeniedException",
    message:
      `User: arn:aws:sts::${account}:assumed-role/${roleName}/${sessionName} is not authorized to perform: ` +
      `logs:CreateLogGroup on resource: arn:aws:logs:${region}:${account}:log-group:${name} ` +
      `because no identity-based policy allows the logs:CreateLogGroup action`,
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("a principal with no logs permissions is refused DescribeLogGroups with AccessDeniedException (400)", async () => {
  expect(
    await caught(() => denied.send(new DescribeLogGroupsCommand({}))),
  ).toEqual({
    name: "AccessDeniedException",
    message:
      `User: arn:aws:sts::${account}:assumed-role/${roleName}/${sessionName} is not authorized to perform: ` +
      `logs:DescribeLogGroups on resource: arn:aws:logs:${region}:${account}:log-group::log-stream: ` +
      `because no identity-based policy allows the logs:DescribeLogGroups action`,
    status: 400,
  });
});

test("a made-up access key is refused with UnrecognizedClientException (400)", async () => {
  const unknown = new CloudWatchLogsClient({
    region,
    credentials: {
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    },
  });
  expect(
    await caught(() => unknown.send(new DescribeLogGroupsCommand({}))),
  ).toEqual({
    name: "UnrecognizedClientException",
    message: "The security token included in the request is invalid.",
    status: 400,
  });
});
