import { expect, expectTypeOf, test, vi } from "vitest";
import { SFNClient } from "@aws-sdk/client-sfn";
import {
  StepFunctions,
  type CreateActivityInput,
  type CreateStateMachineInput,
  type DescribeStateMachineAliasOutput,
  type ListExecutionsInput,
  type UpdateMapRunInput,
  type UpdateStateMachineInput,
} from "../../blueprints/aws/sfn/index.ts";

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
  const owned = { type: "AWS_OWNED_KEY" } as const;
  const managed = { type: "CUSTOMER_MANAGED_KMS_KEY" } as const;
  expectTypeOf(owned).toExtend<Encryption>();
  expectTypeOf(managed).not.toExtend<Encryption>();
  expectTypeOf({ ...managed, kmsKeyId: "key" }).toExtend<Encryption>();
});
