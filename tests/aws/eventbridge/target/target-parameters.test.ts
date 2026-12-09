import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type PutTargetsInput,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { accountId, eb, failure, queues, region, rules } from "../helpers.ts";

const rule = rules();
const queue = queues();

type Target = Omit<PutTargetsInput["Targets"][number], "Id" | "Arn">;

// The aws/eventbridge/target entry of a value that PutTargets refuses.
const invalid = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

test("on an SQS queue target, EcsParameters, BatchParameters, HttpParameters, RedshiftDataParameters, SageMakerPipelineParameters and AppSyncParameters are ValidationException 400 'Parameter(s) {name} not supported for target: {id}.', KinesisParameters 'Kinesis Parameters for target {id} is invalid.' and RunCommandParameters 'Parameter RunCommandParameters is not valid for target {id}.', and change nothing", async () => {
  const { Name: Rule } = await rule("tgt-wrong-type");
  const { arn } = await queue("tgt-wrong-type");
  await eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn }] });
  const account = await accountId();
  const cases: Array<[Target, string]> = [
    [
      {
        EcsParameters: {
          TaskDefinitionArn: `arn:aws:ecs:${region}:${account}:task-definition/bp-nope:1`,
        },
      },
      "Parameter(s) EcsParameters not supported for target: {Id}.",
    ],
    [
      { BatchParameters: { JobDefinition: "bp-nope", JobName: "bp-nope" } },
      "Parameter(s) BatchParameters not supported for target: {Id}.",
    ],
    [
      { HttpParameters: { HeaderParameters: { a: "b" } } },
      "Parameter(s) HttpParameters not supported for target: {Id}.",
    ],
    [
      { RedshiftDataParameters: { Database: "d", Sql: "select 1" } },
      "Parameter(s) RedshiftDataParameters not supported for target: {Id}.",
    ],
    [
      { SageMakerPipelineParameters: { PipelineParameterList: [] } },
      "Parameter(s) SageMakerPipelineParameters not supported for target: {Id}.",
    ],
    [
      { AppSyncParameters: { GraphQLOperation: "query { a }" } },
      "Parameter(s) AppSyncParameters not supported for target: {Id}.",
    ],
    [
      { KinesisParameters: { PartitionKeyPath: "$.id" } },
      "Kinesis Parameters for target {Id} is invalid.",
    ],
    [
      {
        RunCommandParameters: {
          RunCommandTargets: [{ Key: "InstanceIds", Values: ["i-123"] }],
        },
      },
      "Parameter RunCommandParameters is not valid for target {Id}.",
    ],
  ];
  for (const [target, message] of cases) {
    expectError(
      await failure(
        eb.putTargets({ Rule, Targets: [{ Id: "t", Arn: arn, ...target }] }),
      ),
      AwsInvalidInputError,
      invalid(message),
    );
  }
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    { Id: "t", Arn: arn },
  ]);
});

test("an ECS cluster target without EcsParameters is ValidationException 400 'Parameter(s) EcsParameters must be specified for target: {id}.', and a Batch job queue target without BatchParameters 'Parameter(s) BatchParameters must be specified for target: {id}.'", async () => {
  const { Name: Rule } = await rule("tgt-needs-params");
  const account = await accountId();
  const RoleArn = `arn:aws:iam::${account}:role/bp-tgt-unused`;
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          {
            Id: "e",
            Arn: `arn:aws:ecs:${region}:${account}:cluster/bp-nope`,
            RoleArn,
          },
        ],
      }),
    ),
    AwsInvalidInputError,
    invalid("Parameter(s) EcsParameters must be specified for target: {Id}."),
  );
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [
          {
            Id: "j",
            Arn: `arn:aws:batch:${region}:${account}:job-queue/bp-nope`,
            RoleArn,
          },
        ],
      }),
    ),
    AwsInvalidInputError,
    invalid("Parameter(s) BatchParameters must be specified for target: {Id}."),
  );
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([]);
});

test("PutTargets of an ECS cluster that doesn't exist, with only a TaskDefinitionArn, is accepted, and ListTargetsByRule reads EcsParameters with TaskCount 1, EnableECSManagedTags false and EnableExecuteCommand false", async () => {
  const { Name: Rule } = await rule("tgt-ecs");
  const account = await accountId();
  const target = {
    Id: "e",
    Arn: `arn:aws:ecs:${region}:${account}:cluster/bp-nope`,
    RoleArn: `arn:aws:iam::${account}:role/bp-tgt-unused`,
    EcsParameters: {
      TaskDefinitionArn: `arn:aws:ecs:${region}:${account}:task-definition/bp-nope:1`,
    },
  };
  await eb.putTargets({ Rule, Targets: [target] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([
    {
      ...target,
      EcsParameters: {
        ...target.EcsParameters,
        TaskCount: 1,
        EnableECSManagedTags: false,
        EnableExecuteCommand: false,
      },
    },
  ]);
});

test("HttpParameters on an API Gateway target that doesn't exist are accepted and read back when PathParameterValues has a value for each `*` of the ARN's path; another number of values is ValidationException 400 'Parameter(s) not valid for target {id}. Reason: Parameter 'PathParameterValues'. The number of path parameter values provided does not match ...'", async () => {
  const { Name: Rule } = await rule("tgt-http");
  const api = `arn:aws:execute-api:${region}:${await accountId()}:abcdef1234/prod/GET`;
  const HttpParameters = {
    HeaderParameters: { a: "b" },
    QueryStringParameters: { q: "1" },
    PathParameterValues: ["x"],
  };
  expectError(
    await failure(
      eb.putTargets({
        Rule,
        Targets: [{ Id: "a", Arn: `${api}/`, HttpParameters }],
      }),
    ),
    AwsInvalidInputError,
    invalid(
      "Parameter(s) not valid for target {Id}. Reason: Parameter 'PathParameterValues'. The number of path parameter values provided does not match the number of path parameters required by the invoke URL path ('{path}'). Provided '{provided}' expected '{expected}'.",
    ),
  );

  const target = { Id: "a", Arn: `${api}/items/*`, HttpParameters };
  await eb.putTargets({ Rule, Targets: [target] });
  expect((await eb.listTargetsByRule({ Rule })).Targets).toEqual([target]);
});
