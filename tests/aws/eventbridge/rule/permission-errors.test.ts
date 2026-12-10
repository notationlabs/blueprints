import { setTimeout as sleep } from "node:timers/promises";
import {
  AssumeRoleCommand,
  GetCallerIdentityCommand,
  STSClient,
} from "@aws-sdk/client-sts";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  AwsPermissionError,
  EventBridge,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import {
  destroyRole,
  roleName,
  sdk as iam,
  trustPolicy,
} from "../../iam/helpers.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  eb,
  failure,
  name,
  region,
  rules,
  testPattern,
  withoutMetadata,
} from "../helpers.ts";

const rule = rules();
const sts = new STSClient({ region });
const roles: string[] = [];
let account: string;
// A caller with no permissions.
let denied: EventBridge;
let deniedRole: string;
// A caller allowed only events:PutRule, events:DescribeRule and
// events:DeleteRule on bp-* rules of the default bus.
let putOnly: EventBridge;
let putOnlyRole: string;
// A role that EventBridge can assume, for RoleArn.
let eventsRole: string;
// A rule that the test user creates, for the callers to read and change.
let existing: string;

const session = "bp-denied";

// Creates a role that the test user can assume, with `policy` as its inline
// policy, and returns an EventBridge client of a session of it.
async function assumed(label: string, policy?: object) {
  const RoleName = roleName(label);
  roles.push(RoleName);
  const caller = await sts.send(new GetCallerIdentityCommand({}));
  await iam.createRole({
    RoleName,
    AssumeRolePolicyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Effect: "Allow",
          Principal: { AWS: caller.Arn! },
          Action: "sts:AssumeRole",
        },
      ],
    }),
  });
  if (policy) {
    await iam.putRolePolicy({
      RoleName,
      PolicyName: "bp-allowed",
      PolicyDocument: JSON.stringify(policy),
    });
  }
  const started = Date.now();
  for (;;) {
    try {
      const { Credentials } = await sts.send(
        new AssumeRoleCommand({
          RoleArn: `arn:aws:iam::${account}:role/${RoleName}`,
          RoleSessionName: session,
        }),
      );
      const client = new EventBridge({
        region,
        credentials: {
          accessKeyId: Credentials!.AccessKeyId!,
          secretAccessKey: Credentials!.SecretAccessKey!,
          sessionToken: Credentials!.SessionToken!,
        },
      });
      return { RoleName, client };
    } catch (error) {
      if (Date.now() - started > 60_000) throw error;
      await sleep(3000);
    }
  }
}

beforeAll(async () => {
  account = await accountId();
  existing = (await rule("denied-target")).Name;
  ({ RoleName: deniedRole, client: denied } = await assumed("eb-denied"));
  ({ RoleName: putOnlyRole, client: putOnly } = await assumed("eb-put-only", {
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Action: ["events:PutRule", "events:DescribeRule", "events:DeleteRule"],
        Resource: `arn:aws:events:${region}:${account}:rule/bp-*`,
      },
    ],
  }));
  const eventsRoleName = roleName("eb-rule-role");
  roles.push(eventsRoleName);
  eventsRole = (
    await iam.createRole({
      RoleName: eventsRoleName,
      AssumeRolePolicyDocument: trustPolicy("events.amazonaws.com"),
    })
  ).Role!.Arn!;
  // The inline policy and the new role take a few seconds to apply.
  const started = Date.now();
  for (;;) {
    try {
      await putOnly.describeRule({ Name: existing });
      await eb.putRule({
        Name: existing,
        EventPattern: testPattern,
        RoleArn: eventsRole,
      });
      return;
    } catch (error) {
      if (Date.now() - started > 120_000) throw error;
      await sleep(3000);
    }
  }
}, 300_000);

afterAll(async () => {
  for (const RoleName of roles) await destroyRole(RoleName);
});

const accessDenied = {
  kind: "permission",
  code: "AccessDeniedException",
  status: 400,
  message:
    "User: {principal_arn} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
};

function expectDenied(
  error: Error,
  role: string,
  action: string,
  resource: string,
) {
  expectError(error, AwsPermissionError, accessDenied);
  expect(error.message).toBe(
    `User: arn:aws:sts::${account}:assumed-role/${role}/${session} is not authorized to perform: ${action} on resource: ${resource} because no identity-based policy allows the ${action} action`,
  );
}

test("a caller with no permissions is refused PutRule, DescribeRule, EnableRule, DisableRule, DeleteRule and ListRules with AccessDeniedException 400, whose message names the action and the rule's ARN, or `rule/*` for ListRules, and the rule is unchanged", async () => {
  const ruleArn = `arn:aws:events:${region}:${account}:rule/${existing}`;
  const before = withoutMetadata(await eb.describeRule({ Name: existing }));
  for (const [action, call] of [
    [
      "PutRule",
      () => denied.putRule({ Name: existing, EventPattern: testPattern }),
    ],
    ["DescribeRule", () => denied.describeRule({ Name: existing })],
    ["EnableRule", () => denied.enableRule({ Name: existing })],
    ["DisableRule", () => denied.disableRule({ Name: existing })],
    ["DeleteRule", () => denied.deleteRule({ Name: existing })],
  ] as const) {
    expectDenied(
      await failure(call()),
      deniedRole,
      `events:${action}`,
      ruleArn,
    );
  }
  expectDenied(
    await failure(denied.listRules({})),
    deniedRole,
    "events:ListRules",
    `arn:aws:events:${region}:${account}:rule/*`,
  );
  expect(withoutMetadata(await eb.describeRule({ Name: existing }))).toEqual(
    before,
  );
});

test("a caller allowed events:PutRule but not events:TagResource is refused PutRule with Tags of a new rule with AccessDeniedException for events:TagResource, and no rule is created; without Tags it creates the rule", async () => {
  const Name = name("denied-tags");
  rule.track(Name);
  const ruleArn = `arn:aws:events:${region}:${account}:rule/${Name}`;
  expectDenied(
    await failure(
      putOnly.putRule({
        Name,
        EventPattern: testPattern,
        Tags: [{ Key: "team", Value: "a" }],
      }),
    ),
    putOnlyRole,
    "events:TagResource",
    ruleArn,
  );
  expect((await eb.listRules({ NamePrefix: Name })).Rules).toEqual([]);
  await putOnly.putRule({ Name, EventPattern: testPattern });
  expect((await eb.describeRule({ Name })).Arn).toBe(ruleArn);
});

test("a caller allowed events:PutRule but not iam:PassRole is refused PutRule with a RoleArn with AccessDeniedException for iam:PassRole, and no rule is created", async () => {
  const Name = name("denied-role");
  rule.track(Name);
  expectDenied(
    await failure(
      putOnly.putRule({ Name, EventPattern: testPattern, RoleArn: eventsRole }),
    ),
    putOnlyRole,
    "iam:PassRole",
    eventsRole,
  );
  expect((await eb.listRules({ NamePrefix: Name })).Rules).toEqual([]);
});

test("a made-up access key is refused ListRules with UnrecognizedClientException 400 'The security token included in the request is invalid.'", async () => {
  const unknown = new EventBridge({
    region,
    credentials: {
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    },
  });
  expectError(await failure(unknown.listRules({})), AwsPermissionError, {
    kind: "permission",
    code: "UnrecognizedClientException",
    status: 400,
    message: "The security token included in the request is invalid.",
  });
});
