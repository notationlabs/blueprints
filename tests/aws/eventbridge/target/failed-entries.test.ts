import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  eb,
  failure,
  name,
  queues,
  region,
  rules,
  withoutMetadata,
} from "../helpers.ts";

const rule = rules();
const queue = queues();

// An account that isn't the test account.
const OTHER_ACCOUNT = "111122223333";
const OTHER_REGION = region === "us-east-1" ? "us-west-2" : "us-east-1";

test("PutTargets refuses the ARN of a service that can't be a target, such as S3, DynamoDB, IAM, EC2 or a made-up service, with ValidationException 400 '{service} is not a supported service for a target.', and an ARN of another partition with AccessDeniedException 400 'Access to the resource {arn} is denied. Reason: Adding cross-region target is not permitted.'; each throws for the whole request, also when the request's other target is valid, and adds neither", async () => {
  const { Name: Rule } = await rule("tgt-unsupported");
  const { arn } = await queue("tgt-unsupported");
  const account = await accountId();
  const unsupported = [
    ["s3", "arn:aws:s3:::bp-nope"],
    ["dynamodb", `arn:aws:dynamodb:${region}:${account}:table/bp-nope`],
    ["iam", `arn:aws:iam::${account}:role/bp-nope`],
    ["ec2", `arn:aws:ec2:${region}:${account}:instance/i-0123456789abcdef0`],
    ["notaservice", `arn:aws:notaservice:${region}:${account}:thing/bp-nope`],
  ] as const;
  const otherPartition = [
    `arn:aws-cn:sqs:cn-north-1:${account}:bp-nope`,
    `arn:aws-us-gov:sqs:us-gov-west-1:${account}:bp-nope`,
  ];
  for (const targets of [
    (Arn: string) => [{ Id: "x", Arn }],
    (Arn: string) => [
      { Id: "ok", Arn: arn },
      { Id: "x", Arn },
    ],
  ]) {
    for (const [service, Arn] of unsupported) {
      const error = await failure(
        eb.putTargets({ Rule, Targets: targets(Arn) }),
      );
      expectError(error, AwsInvalidInputError, {
        kind: "invalid input",
        code: "ValidationException",
        status: 400,
        message: "{service} is not a supported service for a target.",
      });
      expect(error.message).toBe(
        `${service} is not a supported service for a target.`,
      );
    }
    for (const Arn of otherPartition) {
      const error = await failure(
        eb.putTargets({ Rule, Targets: targets(Arn) }),
      );
      expectError(error, AwsPermissionError, {
        kind: "permission",
        code: "AccessDeniedException",
        status: 400,
        message:
          "Access to the resource {Arn} is denied. Reason: Adding cross-region target is not permitted.",
      });
      expect(error.message).toContain(Arn);
    }
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("a PutTargets request with a valid target and the event bus of another account without a RoleArn, or with a target over the rule's limit of 5, throws for the whole request and changes nothing, instead of answering FailedEntries", async () => {
  const { Name: Rule } = await rule("tgt-batch-throws");
  const { arn } = await queue("tgt-batch-throws");
  const bus = `arn:aws:events:${region}:${OTHER_ACCOUNT}:event-bus/default`;
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          { Id: "ok", Arn: arn },
          { Id: "x", Arn: bus },
        ],
      }),
    ),
    AwsPermissionError,
    {
      kind: "permission",
      code: "AccessDeniedException",
      status: 400,
      message:
        "Access to the resource {Arn} is denied. Reason: EventBus does not exist or its policy does not allow this operation.",
    },
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);

  const five = ["a", "b", "c", "d", "e"].map((Id) => ({ Id, Arn: arn }));
  await eb.putTargets({ Rule, Targets: five });
  // The change of `a` is valid; the new target `f` is over the limit.
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          { Id: "a", Arn: arn, Input: "1" },
          { Id: "f", Arn: arn },
        ],
      }),
    ),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "LimitExceededException",
      status: 400,
      message: "The requested resource exceeds the maximum number allowed.",
    },
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual(five);
});

test("with a RoleArn, PutTargets accepts the event bus of another account that hasn't allowed the test account, and of the same account in another region, answering FailedEntryCount 0 and FailedEntries []", async () => {
  const { Name: Rule } = await rule("tgt-bus-role");
  const account = await accountId();
  const RoleArn = `arn:aws:iam::${account}:role/${name("tgt-missing")}`;
  const targets = [
    {
      Id: "a",
      Arn: `arn:aws:events:${region}:${OTHER_ACCOUNT}:event-bus/default`,
      RoleArn,
    },
    {
      Id: "r",
      Arn: `arn:aws:events:${OTHER_REGION}:${account}:event-bus/default`,
      RoleArn,
    },
  ];
  expect(
    withoutMetadata(await eb.putTargets({ Rule, Targets: targets })),
  ).toEqual({
    FailedEntryCount: 0,
    FailedEntries: [],
  });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual(targets);
});

test("in 8 rounds of 5 RemoveTargets and 5 PutTargets of the same target at the same time, some PutTargets answer FailedEntries [{ErrorCode ConcurrentModificationException}], while every RemoveTargets answers FailedEntryCount 0 and FailedEntries []", async () => {
  const { Name: Rule } = await rule("tgt-remove-concurrent");
  const { arn } = await queue("tgt-remove-concurrent");

  let putsFailed = 0;
  for (let round = 0; round < 8; round++) {
    await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
    const answers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        i % 2
          ? eb.removeTargets({ Rule, Ids: ["t"] }).then((answer) => ({
              call: "remove",
              body: withoutMetadata(answer),
            }))
          : eb
              .putTargets({
                Rule,
                Targets: [{ Id: "t", Arn: arn, Input: String(i) }],
              })
              .then((answer) => ({
                call: "put",
                body: withoutMetadata(answer),
              })),
      ),
    );
    for (const { call, body } of answers) {
      if (call === "remove" || body.FailedEntryCount === 0) {
        expect(body).toEqual({ FailedEntryCount: 0, FailedEntries: [] });
      } else {
        putsFailed++;
        expect(body.FailedEntryCount).toBe(1);
        expect(body.FailedEntries).toEqual([
          {
            TargetId: "t",
            ErrorCode: "ConcurrentModificationException",
            ErrorMessage: "Target t was modified concurrently.",
          },
        ]);
      }
    }
  }
  // The calls did collide, so RemoveTargets had the chance to fail.
  expect(putsFailed).toBeGreaterThan(0);
});

test("RemoveTargets of an Id that the rule doesn't have, alone or with one that it has, answers FailedEntryCount 0 and FailedEntries [] and removes the one that it has", async () => {
  const { Name: Rule } = await rule("tgt-remove-missing");
  const { arn } = await queue("tgt-remove-missing");
  await eb.putTargets({
    Rule,
    Targets: [
      { Id: "a", Arn: arn },
      { Id: "b", Arn: arn },
    ],
  });
  for (const Ids of [["nope"], ["a", "nope"]]) {
    expect(withoutMetadata(await eb.removeTargets({ Rule, Ids }))).toEqual({
      FailedEntryCount: 0,
      FailedEntries: [],
    });
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "b", Arn: arn },
  ]);
});
