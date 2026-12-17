import { expect, test } from "vitest";
import { AwsPermissionError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import { temporaryKey } from "../encryption.ts";
import {
  account,
  authorized,
  client,
  definition,
  execution,
  failure,
  name,
  pass,
  region,
  resources,
  until,
} from "../helpers.ts";

const {
  register,
  role,
  caller,
  activity,
  machine,
  create,
  update,
  publish,
  trackExecution,
} = resources();

async function denied(request: Promise<unknown>, action: string) {
  const error = await failure(request);
  expectError(error, AwsPermissionError, {
    code: "KmsAccessDeniedException",
    status: 400,
  });
  expect(error.message.match(/not authorized to perform: (kms:\w+)/)?.[1]).toBe(
    action,
  );
}

// A new role's key grant can reach KMS after its Step Functions policy works.
async function withGrant<T>(request: () => Promise<T>) {
  const result = await until(
    async () => {
      try {
        return await request();
      } catch (error) {
        if (
          error instanceof AwsPermissionError &&
          error.code === "KmsAccessDeniedException"
        )
          return undefined;
        throw error;
      }
    },
    (value) => value !== undefined,
  );
  return result!;
}

test(
  "Activity registration, workflow writes, task polling and synchronous results need different key permissions",
  { tags: ["cost"] },
  async () => {
    const key = await temporaryKey(register);
    const grant = (...actions: string[]) => ({
      Effect: "Allow",
      Action: actions,
      Resource: key.keyArn,
    });
    const roleArn = await role([grant("kms:GenerateDataKey", "kms:Decrypt")]);
    const standard = name();
    const express = name();
    const job = name();
    const runs = [name(), name()];
    const { stateMachineArn } = await machine(roleArn, { name: standard });
    const prefix = "arn:aws:states:" + region + ":" + (await account()) + ":";
    const expressArn = prefix + "stateMachine:" + express;
    const arns = runs.map(
      (run) => prefix + "execution:" + standard + ":" + run,
    );
    const permissions = [
      {
        Effect: "Allow",
        Action: [
          "states:DescribeStateMachine",
          "states:CreateStateMachine",
          "states:UpdateStateMachine",
          "states:CreateActivity",
          "states:GetActivityTask",
          "states:StartExecution",
          "states:StopExecution",
          "states:StartSyncExecution",
        ],
        Resource: [
          stateMachineArn,
          expressArn,
          prefix + "activity:" + job,
          ...arns,
        ],
      },
      {
        Effect: "Allow",
        Action: "iam:PassRole",
        Resource: roleArn,
        Condition: {
          StringEquals: { "iam:PassedToService": "states.amazonaws.com" },
        },
      },
    ];
    async function session(...actions: string[]) {
      const as = await caller(
        actions.length ? [...permissions, grant(...actions)] : permissions,
      );
      await authorized(() =>
        as.describeStateMachine({
          stateMachineArn,
          includedData: "METADATA_ONLY",
        }),
      );
      return as;
    }
    const plain = await session();
    const describe = await session("kms:DescribeKey");
    const generate = await session("kms:GenerateDataKey");
    const writer = await session("kms:DescribeKey", "kms:GenerateDataKey");
    const encryptionConfiguration = {
      type: "CUSTOMER_MANAGED_KMS_KEY",
      kmsKeyId: key.keyArn,
    } as const;
    const registration = { name: job, encryptionConfiguration };
    await denied(activity(registration, plain), "kms:DescribeKey");
    await denied(activity(registration, generate), "kms:DescribeKey");
    const { activityArn } = await withGrant(() =>
      activity(registration, describe),
    );
    expect(
      (await client.describeActivity({ activityArn })).encryptionConfiguration,
    ).toMatchObject(encryptionConfiguration);

    const initial = {
      name: express,
      type: "EXPRESS",
      definition: pass,
      roleArn,
      encryptionConfiguration,
    } as const;
    const change = {
      stateMachineArn,
      definition: definition({
        Type: "Task",
        Resource: activityArn,
        TimeoutSeconds: 120,
        End: true,
      }),
      encryptionConfiguration,
    };
    for (const [as, missing] of [
      [describe, "kms:GenerateDataKey"],
      [generate, "kms:DescribeKey"],
    ] as const) {
      await denied(create(initial, as), missing);
      await denied(update(change, as), missing);
    }
    expect(
      (await withGrant(() => create(initial, writer))).stateMachineArn,
    ).toBe(expressArn);
    const { revisionId } = await update(change, writer);
    expect(revisionId).toEqual(expect.any(String));
    const changed = await until(
      () => client.describeStateMachine({ stateMachineArn }),
      (result) => result.revisionId === revisionId,
    );
    expect(changed.encryptionConfiguration).toMatchObject(
      encryptionConfiguration,
    );
    expect(changed.definition).toBe(change.definition);
    const { stateMachineVersionArn } = await publish({
      stateMachineArn,
      revisionId,
    });

    const reader = await session("kms:Decrypt");
    const decrypted = await withGrant(() =>
      reader.describeStateMachine({ stateMachineArn }),
    );
    expect(decrypted.definition).toBe(change.definition);
    const sync = { stateMachineArn: expressArn, input: '{"private":true}' };
    await denied(writer.startSyncExecution(sync), "kms:Decrypt");
    const metadata = await plain.startSyncExecution({
      ...sync,
      includedData: "METADATA_ONLY",
    });
    expect(metadata.status).toBe("SUCCEEDED");
    expect(metadata).not.toHaveProperty("input");
    expect(metadata).not.toHaveProperty("output");
    expect(await reader.startSyncExecution(sync)).toMatchObject({
      status: "SUCCEEDED",
      output: sync.input,
    });

    for (const [index, run] of runs.entries()) {
      const input = JSON.stringify({ index });
      const { executionArn } = await plain.startExecution({
        stateMachineArn: stateMachineVersionArn,
        name: run,
        input,
      });
      trackExecution(executionArn);
      expect(executionArn).toBe(arns[index]);
      const id = { executionArn };
      await until(
        () => client.getExecutionHistory(id),
        (history) =>
          history.events.some((event) => event.type === "ActivityScheduled"),
      );
      if (index === 0) {
        await denied(writer.getActivityTask({ activityArn }), "kms:Decrypt");
      } else {
        const task = await reader.getActivityTask({ activityArn });
        expect(task.input).toBe(input);
        expect(task.taskToken).toEqual(expect.any(String));
      }
      const reason =
        index === 0 ? {} : { error: "Stopped", cause: "Job cancelled" };
      const { stopDate } = await plain.stopExecution({ ...id, ...reason });
      expect(stopDate).toBeInstanceOf(Date);
      const stopped = await execution(executionArn, "ABORTED");
      expect(stopped).toMatchObject({ ...reason, stopDate });
      if (index === 0) {
        expect(stopped).not.toHaveProperty("error");
        expect(stopped).not.toHaveProperty("cause");
      }
    }
  },
);
