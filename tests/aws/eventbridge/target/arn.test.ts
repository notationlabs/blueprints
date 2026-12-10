import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPermissionError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  accountId,
  buses,
  eb,
  failure,
  name,
  region,
  rules,
} from "../helpers.ts";

const rule = rules();
const bus = buses();

// An account that isn't the test account.
const OTHER_ACCOUNT = "111122223333";
const OTHER_REGION = region === "us-east-1" ? "us-west-2" : "us-east-1";

// The aws/eventbridge/target entry of a value that PutTargets refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

test("PutTargets doesn't check that the target exists: the ARNs of an SQS queue, a Lambda function, a CloudWatch Logs log group and an API destination that don't exist, and of an SQS queue and a Lambda function in another region, are accepted and read back", async () => {
  const { Name: Rule } = await rule("tgt-arn-missing");
  const account = await accountId();
  const missing = name("tgt-missing");
  const targets = [
    { Id: "a", Arn: `arn:aws:sqs:${region}:${account}:${missing}` },
    { Id: "b", Arn: `arn:aws:lambda:${region}:${account}:function:${missing}` },
    {
      Id: "c",
      Arn: `arn:aws:logs:${region}:${account}:log-group:/aws/events/${missing}`,
    },
    {
      Id: "d",
      Arn: `arn:aws:events:${region}:${account}:api-destination/${missing}/abcd`,
      RoleArn: `arn:aws:iam::${account}:role/${missing}`,
    },
    { Id: "e", Arn: `arn:aws:sqs:${OTHER_REGION}:${account}:${missing}` },
  ];
  await eb.putTargets({ Rule, Targets: targets });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual(targets);

  // A rule has at most 5 targets, so the sixth ARN takes the place of one.
  await eb.removeTargets({ Rule, Ids: ["e"] });
  const other = {
    Id: "f",
    Arn: `arn:aws:lambda:${OTHER_REGION}:${account}:function:${missing}`,
  };
  await eb.putTargets({ Rule, Targets: [other] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    ...targets.slice(0, 4),
    other,
  ]);
});

test("an Arn or a RoleArn that isn't an ARN, and a RoleArn that is the ARN of an SQS queue, are ValidationException 400 'Parameter {value} is not valid. Reason: Provided Arn is not in correct format.'", async () => {
  const { Name: Rule } = await rule("tgt-arn-format");
  const account = await accountId();
  const queueArn = `arn:aws:sqs:${region}:${account}:bp-tgt-unused`;
  for (const [target, value] of [
    [{ Arn: "garbage" }, "garbage"],
    [{ Arn: queueArn, RoleArn: "garbage" }, "garbage"],
    [{ Arn: queueArn, RoleArn: queueArn }, queueArn],
  ] as const) {
    const error = await failure(
      eb.putTargets({ Rule, Targets: [{ Id: "t", ...target }] }),
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalid(
        "Parameter {value} is not valid. Reason: Provided Arn is not in correct format.",
      ),
    );
    expect(error.message).toContain(`Parameter ${value} is not valid.`);
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("without a RoleArn, a Step Functions state machine, an event bus of the same account in the same or another region, and an SQS queue or a Lambda function of another account are ValidationException 400 'RoleArn is required for target {arn}.', and a Kinesis stream 'Rule {rule} does not have RoleArn assigned to invoke target {arn}.'", async () => {
  const { Name: Rule } = await rule("tgt-role-needed");
  const { EventBusArn } = await bus("tgt-role-needed");
  const account = await accountId();
  for (const Arn of [
    `arn:aws:states:${region}:${account}:stateMachine:bp-nope`,
    EventBusArn!,
    `arn:aws:events:${OTHER_REGION}:${account}:event-bus/default`,
    `arn:aws:sqs:${region}:${OTHER_ACCOUNT}:bp-nope`,
    `arn:aws:lambda:${region}:${OTHER_ACCOUNT}:function:bp-nope`,
  ]) {
    const error = await failure(
      eb.putTargets({ Rule, Targets: [{ Id: "t", Arn }] }),
    );
    expectError(
      error,
      AwsInvalidInputError,
      invalid("RoleArn is required for target {Arn}."),
    );
    expect(error.message).toBe(`RoleArn is required for target ${Arn}.`);
  }
  const stream = `arn:aws:kinesis:${region}:${account}:stream/bp-nope`;
  const error = await failure(
    eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: stream }] }),
  );
  expectError(
    error,
    AwsInvalidInputError,
    invalid(
      "Rule {Rule} does not have RoleArn assigned to invoke target {Arn}.",
    ),
  );
  expect(error.message).toBe(
    `Rule ${Rule} does not have RoleArn assigned to invoke target ${stream}.`,
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("PutTargets doesn't check the RoleArn: the ARN of a role that doesn't exist is accepted for a Kinesis stream, a Step Functions state machine and another event bus, and a RoleArn on an SQS queue and a Lambda function is accepted and read back", async () => {
  const { Name: Rule } = await rule("tgt-role-unchecked");
  const { EventBusArn } = await bus("tgt-role-unchecked");
  const account = await accountId();
  const RoleArn = `arn:aws:iam::${account}:role/${name("tgt-missing")}`;
  const targets = [
    { Id: "b", Arn: EventBusArn!, RoleArn },
    {
      Id: "k",
      Arn: `arn:aws:kinesis:${region}:${account}:stream/bp-nope`,
      RoleArn,
    },
    {
      Id: "l",
      Arn: `arn:aws:lambda:${region}:${account}:function:bp-nope`,
      RoleArn,
    },
    { Id: "q", Arn: `arn:aws:sqs:${region}:${account}:bp-nope`, RoleArn },
    {
      Id: "s",
      Arn: `arn:aws:states:${region}:${account}:stateMachine:bp-nope`,
      RoleArn,
    },
  ];
  await eb.putTargets({ Rule, Targets: targets });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual(targets);
});

test("the rule's own event bus as the target is ValidationException 400 'Source EventBus and Target EventBus must not be the same.'", async () => {
  const { Name: Rule } = await rule("tgt-same-bus");
  const Arn = `arn:aws:events:${region}:${await accountId()}:event-bus/default`;
  expectError(
    await failure(eb.putTargets({ Rule, Targets: [{ Id: "t", Arn }] })),
    AwsInvalidInputError,
    invalid("Source EventBus and Target EventBus must not be the same."),
  );
});

test("the event bus of another account that hasn't allowed the test account is AccessDeniedException 400 'Access to the resource {arn} is denied. Reason: EventBus does not exist or its policy does not allow this operation.'", async () => {
  const { Name: Rule } = await rule("tgt-other-account");
  const Arn = `arn:aws:events:${region}:${OTHER_ACCOUNT}:event-bus/default`;
  const error = await failure(
    eb.putTargets({ Rule, Targets: [{ Id: "t", Arn }] }),
  );
  expectError(error, AwsPermissionError, {
    kind: "permission",
    code: "AccessDeniedException",
    status: 400,
    message:
      "Access to the resource {Arn} is denied. Reason: EventBus does not exist or its policy does not allow this operation.",
  });
  expect(error.message).toContain(Arn);
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});
