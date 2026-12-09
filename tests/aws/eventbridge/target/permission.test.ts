import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  assumedClients,
  eb,
  failure,
  name,
  queues,
  region,
  rules,
  sessionName,
} from "../helpers.ts";

const rule = rules();
const queue = queues();
const assumed = assumedClients();

const denied = {
  kind: "permission",
  code: "AccessDeniedException",
  status: 400,
  message:
    "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action} action",
};

test("a caller without EventBridge permissions is refused PutTargets, RemoveTargets and ListTargetsByRule with AccessDeniedException 400 'User: {principal} is not authorized to perform: events:{call} on resource: {rule ARN} because no identity-based policy allows the events:{call} action', and the rule's target is kept", async () => {
  const { Name: Rule, RuleArn } = await rule("tgt-perm");
  const { arn } = await queue("tgt-perm");
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
  const { client, role, account } = await assumed("tgt-perm-none");
  const principal = `arn:aws:sts::${account}:assumed-role/${role}/${sessionName}`;
  const calls: Array<[string, () => Promise<unknown>]> = [
    [
      "PutTargets",
      () => client.putTargets({ Rule, Targets: [{ Id: "u", Arn: arn }] }),
    ],
    ["RemoveTargets", () => client.removeTargets({ Rule, Ids: ["t"] })],
    ["ListTargetsByRule", () => client.listTargetsByRule({ Rule })],
  ];
  for (const [call, make] of calls) {
    const error = await failure(make());
    expectError(error, AwsPermissionError, denied);
    expect(error.message).toBe(
      `User: ${principal} is not authorized to perform: events:${call} on resource: ${RuleArn} because no identity-based policy allows the events:${call} action`,
    );
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn },
  ]);
});

test("PutTargets with a RoleArn by a caller allowed events:PutTargets but not iam:PassRole on the role is AccessDeniedException 400 'User: {principal} is not authorized to perform: iam:PassRole on resource: {role ARN} ...', and adds nothing", async () => {
  const { Name: Rule } = await rule("tgt-passrole");
  const { client } = await assumed("tgt-passrole", {
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Action: ["events:PutTargets"],
        Resource: "*",
      },
    ],
  });
  const account = await accountId();
  const RoleArn = `arn:aws:iam::${account}:role/${name("tgt-passrole")}`;
  const error = await failure(
    client.putTargets({
      Rule,
      Targets: [
        {
          Id: "k",
          Arn: `arn:aws:kinesis:${region}:${account}:stream/bp-nope`,
          RoleArn,
        },
      ],
    }),
  );
  expectError(error, AwsPermissionError, denied);
  expect(error.message).toContain(
    `is not authorized to perform: iam:PassRole on resource: ${RoleArn}`,
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});
