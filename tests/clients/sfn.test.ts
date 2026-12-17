import { expect, expectTypeOf, test, vi } from "vitest";
import {
  ConflictException,
  ServiceQuotaExceededException,
  SFNClient,
} from "@aws-sdk/client-sfn";
import {
  AwsPreconditionError,
  AwsQuotaExceededError,
  AwsUnavailableError,
  StepFunctions,
  type CreateActivityInput,
  type CreateStateMachineInput,
  type DescribeActivityOutput,
  type DescribeStateMachineAliasOutput,
  type DescribeStateMachineOutput,
  type ListExecutionsInput,
  type UpdateMapRunInput,
  type UpdateStateMachineInput,
} from "../../blueprints/aws/sfn/index.ts";

test("version refusals match only the operation that can return them", async () => {
  const send = vi.spyOn(SFNClient.prototype, "send");
  try {
    const client = new StepFunctions({ region: "eu-west-2" });
    const publish = () =>
      client.publishStateMachineVersion({
        stateMachineArn: "machine",
        revisionId: "INITIAL",
      });
    const remove = () =>
      client.deleteStateMachineVersion({ stateMachineVersionArn: "version" });
    const stale =
      "Failed to publish the State Machine version for revision INITIAL. The current State Machine revision is rev2.";
    const inUse =
      "Version to be deleted must not be referenced by an alias. Current list of aliases referencing this version: [live]";
    function conflict(message: string, httpStatusCode = 400) {
      send.mockRejectedValueOnce(
        new ConflictException({ $metadata: { httpStatusCode }, message }),
      );
    }
    for (const [write, own, other] of [
      [publish, stale, inUse],
      [remove, inUse, stale],
    ] as const) {
      conflict(own);
      await expect(write()).rejects.toBeInstanceOf(AwsPreconditionError);
      conflict(other);
      await expect(write()).rejects.toBeInstanceOf(AwsUnavailableError);
      for (const status of [400, 409]) {
        conflict("Concurrent update", status);
        await expect(write()).rejects.toBeInstanceOf(AwsUnavailableError);
      }
    }
    for (const httpStatusCode of [400, 402]) {
      send.mockRejectedValueOnce(
        new ServiceQuotaExceededException({
          $metadata: { httpStatusCode },
          message: "Version quota exceeded",
        }),
      );
      await expect(publish()).rejects.toBeInstanceOf(AwsQuotaExceededError);
    }
  } finally {
    send.mockRestore();
  }
});

test("alias writes leave missing weights for Step Functions to assign", async () => {
  const send = vi
    .spyOn(SFNClient.prototype, "send")
    .mockResolvedValue({} as never);
  try {
    const client = new StepFunctions({ region: "eu-west-2" });
    const stateMachineAliasArn = "alias";
    const routingConfiguration = [
      { stateMachineVersionArn: "one", weight: 100 },
      { stateMachineVersionArn: "two" },
    ];
    await client.createStateMachineAlias({
      name: "blue",
      routingConfiguration,
    });
    await client.updateStateMachineAlias({
      stateMachineAliasArn,
      routingConfiguration,
    });
    await client.updateStateMachineAlias({
      stateMachineAliasArn,
      description: "new",
    });
    const inputs = send.mock.calls.map(([command]) => command.input);
    expect(inputs).toEqual([
      { name: "blue", routingConfiguration },
      { stateMachineAliasArn, routingConfiguration },
      { stateMachineAliasArn, description: "new" },
    ]);
    expect(routingConfiguration[1]).not.toHaveProperty("weight");
    expectTypeOf<
      DescribeStateMachineAliasOutput["routingConfiguration"][number]["weight"]
    >().toEqualTypeOf<number>();
  } finally {
    send.mockRestore();
  }
});

test("execution lists take one parent and Map Run updates take at least one change", () => {
  const machine = { stateMachineArn: "machine" };
  const run = { mapRunArn: "run" };
  expectTypeOf(machine).toExtend<ListExecutionsInput>();
  expectTypeOf(run).toExtend<ListExecutionsInput>();
  expectTypeOf({}).not.toExtend<ListExecutionsInput>();
  expectTypeOf({ ...run, ...machine }).not.toExtend<ListExecutionsInput>();
  expectTypeOf(run).not.toExtend<UpdateMapRunInput>();
  expectTypeOf({
    ...run,
    maxConcurrency: 0,
    toleratedFailurePercentage: 0,
  }).toExtend<UpdateMapRunInput>();
  expectTypeOf({
    ...machine,
    publish: true,
  }).not.toExtend<UpdateStateMachineInput>();
  expectTypeOf({
    ...machine,
    tracingConfiguration: {},
  }).toExtend<UpdateStateMachineInput>();
});

test("machine and activity encryption require a key only for customer managed encryption", () => {
  type Encryption = NonNullable<
    CreateStateMachineInput["encryptionConfiguration"]
  >;
  expectTypeOf<Encryption>().toEqualTypeOf<
    NonNullable<CreateActivityInput["encryptionConfiguration"]>
  >();
  expectTypeOf<
    DescribeActivityOutput["encryptionConfiguration"]
  >().toEqualTypeOf<Encryption>();
  expectTypeOf<
    DescribeStateMachineOutput["encryptionConfiguration"]
  >().toEqualTypeOf<Encryption>();
  const owned = { type: "AWS_OWNED_KEY" } as const;
  const managed = { type: "CUSTOMER_MANAGED_KMS_KEY" } as const;
  expectTypeOf(owned).toExtend<Encryption>();
  expectTypeOf(managed).not.toExtend<Encryption>();
  expectTypeOf({ ...managed, kmsKeyId: "key" }).toExtend<Encryption>();
});
