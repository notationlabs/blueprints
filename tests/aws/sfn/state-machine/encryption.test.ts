import { setTimeout as sleep } from "node:timers/promises";
import { KMS } from "@aws-sdk/client-kms";
import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsPermissionError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import { verifyEncryptionErrors } from "../encryption.ts";
import { distributed } from "../maps.ts";
import {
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

const { role, machine, create, update, activity, start, register, caller } =
  resources();

test(
  "Create and update validate the key type, key reference and reuse interval",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const { stateMachineArn } = await machine(roleArn);
    await verifyEncryptionErrors((encryptionConfiguration) =>
      machine(roleArn, { encryptionConfiguration }),
    );
    await verifyEncryptionErrors((encryptionConfiguration) =>
      update({ stateMachineArn, definition: pass, encryptionConfiguration }),
    );
    const read = await client.describeStateMachine({ stateMachineArn });
    expect(read.encryptionConfiguration).toMatchObject({
      type: "AWS_OWNED_KEY",
    });
    expect(read).not.toHaveProperty("revisionId");
  },
);

async function temporaryKey() {
  const kms = new KMS({ region });
  const { KeyMetadata } = await kms.createKey({
    Description: "Step Functions fixture " + name(),
  });
  const KeyId = KeyMetadata!.Arn!;
  register(KeyId, async () => {
    await kms.scheduleKeyDeletion({ KeyId, PendingWindowInDays: 7 });
    await until(
      () => kms.describeKey({ KeyId }),
      (r) => r.KeyMetadata?.KeyState === "PendingDeletion",
    );
  });
  const AliasName = "alias/" + name();
  await kms.createAlias({ AliasName, TargetKeyId: KeyId });
  register(AliasName, () => kms.deleteAlias({ AliasName }));
  return {
    keyArn: KeyId,
    keyId: KeyMetadata!.KeyId!,
    alias: AliasName,
    async disable() {
      await kms.disableKey({ KeyId });
      await until(
        () => kms.describeKey({ KeyId }),
        (result) => result.KeyMetadata?.KeyState === "Disabled",
      );
    },
    async enable() {
      await kms.enableKey({ KeyId });
      await until(
        () => kms.describeKey({ KeyId }),
        (result) => result.KeyMetadata?.KeyState === "Enabled",
      );
    },
  };
}

test(
  "Metadata reads bypass decryption for machines, versions and executions but require it for labelled Map processors",
  { tags: ["cost"] },
  async () => {
    const key = await temporaryKey();
    const roleArn = await role([
      {
        Effect: "Allow",
        Action: ["kms:Decrypt", "kms:GenerateDataKey"],
        Resource: key.keyArn,
      },
    ]);
    const type = "CUSTOMER_MANAGED_KMS_KEY";
    const config = { type, kmsKeyId: key.keyArn } as const;
    const first = {
      name: name(),
      definition: pass,
      roleArn,
      encryptionConfiguration: config,
    };
    const { stateMachineArn } = await create(first);
    const id = { stateMachineArn };
    const read = () => client.describeStateMachine(id);
    const stored = (await read()).encryptionConfiguration;
    expect
      .soft(stored)
      .toMatchObject({ ...config, kmsDataKeyReusePeriodSeconds: 300 });
    expectError(
      await failure(
        create({
          ...first,
          encryptionConfiguration: { type: "AWS_OWNED_KEY" },
        }),
      ),
      AwsAlreadyExistsError,
      { code: "StateMachineAlreadyExists", status: 400 },
    );
    const registration = {
      name: name(),
      encryptionConfiguration: { type, kmsKeyId: key.alias },
    } as const;
    const { activityArn } = await activity(registration);
    const registered = await client.describeActivity({ activityArn });
    expect
      .soft(registered.encryptionConfiguration)
      .toMatchObject({ ...config, kmsDataKeyReusePeriodSeconds: 300 });
    expectError(
      await failure(activity({ name: registration.name })),
      AwsAlreadyExistsError,
      { code: "ActivityAlreadyExists", status: 400 },
    );
    const changed = {
      type,
      kmsKeyId: key.keyId,
      kmsDataKeyReusePeriodSeconds: 60,
    } as const;
    const { stateMachineVersionArn, revisionId } = await update({
      ...id,
      definition: pass,
      encryptionConfiguration: changed,
      publish: true,
    });
    const version = { stateMachineArn: stateMachineVersionArn! };
    const current = await until(read, (x) => x.revisionId === revisionId);
    expect
      .soft(current.encryptionConfiguration)
      .toMatchObject({ ...config, kmsDataKeyReusePeriodSeconds: 60 });
    const child = { Type: "Pass", End: true };
    const map = definition(distributed(child));
    await update({
      ...id,
      definition: map,
      encryptionConfiguration: { ...config, kmsDataKeyReusePeriodSeconds: 900 },
    });
    const traced = await update({
      ...id,
      tracingConfiguration: { enabled: true },
    });
    expect(traced.revisionId).toEqual(expect.any(String));
    const latest = await until(read, (x) => x.revisionId === traced.revisionId);
    expect(latest.tracingConfiguration).toMatchObject({ enabled: true });
    expect(latest.encryptionConfiguration).toMatchObject({
      ...config,
      kmsDataKeyReusePeriodSeconds: 900,
    });
    await sleep(10000);
    const { executionArn } = await start(version);
    const run = { executionArn };
    await execution(executionArn, "SUCCEEDED");
    const reader = await caller([
      {
        Effect: "Allow",
        Action: [
          "states:DescribeStateMachine",
          "states:DescribeStateMachineForExecution",
          "states:DescribeExecution",
          "states:GetExecutionHistory",
        ],
        Resource: [stateMachineArn, executionArn],
      },
    ]);
    const meta = { includedData: "METADATA_ONLY" } as const;
    for (const machine of [id, version]) {
      const result = await authorized(() =>
        reader.describeStateMachine({ ...machine, ...meta }),
      );
      expect(result.definition).toBe("{}");
      expect(result.stateMachineArn).toBe(machine.stateMachineArn);
    }
    const snapshot = await authorized(() =>
      reader.describeStateMachineForExecution({
        ...run,
        ...meta,
      }),
    );
    expect(snapshot.definition).toBe("{}");
    const summary = await authorized(() =>
      reader.describeExecution({ ...run, ...meta }),
    );
    expect(summary.status).toBe("SUCCEEDED");
    expect(summary).not.toHaveProperty("input");
    expect(summary).not.toHaveProperty("output");
    for (const request of [
      () => reader.describeStateMachine(id),
      () => reader.describeStateMachine(version),
      () => reader.describeStateMachineForExecution(run),
      () => reader.describeExecution(run),
      () => reader.getExecutionHistory(run),
    ]) {
      expectError(await failure(request()), AwsPermissionError, {
        code: "KmsAccessDeniedException",
        status: 400,
      });
    }
    expect((await read()).definition).toBe(map);
    const labelled = { stateMachineArn: stateMachineArn + "/Orders" };
    const processor = await client.describeStateMachine(labelled);
    expect(JSON.parse(processor.definition)).toEqual({
      StartAt: "Run",
      States: { Run: child },
    });
    expect(
      (await client.describeStateMachine({ ...labelled, ...meta })).definition,
    ).toBe(processor.definition);
    expectError(
      await failure(reader.describeStateMachine({ ...labelled, ...meta })),
      AwsPermissionError,
      {
        code: "AccessDeniedException",
        status: 400,
      },
    );
    const labelledReader = await caller([
      {
        Effect: "Allow",
        Action: "states:DescribeStateMachine",
        Resource: [stateMachineArn, labelled.stateMachineArn],
      },
    ]);
    await authorized(() =>
      labelledReader.describeStateMachine({ ...id, ...meta }),
    );
    for (const input of [labelled, { ...labelled, ...meta }]) {
      expectError(
        await failure(labelledReader.describeStateMachine(input)),
        AwsPermissionError,
        {
          code: "KmsAccessDeniedException",
          status: 400,
        },
      );
    }
    expect(
      (await client.describeStateMachineForExecution(run)).definition,
    ).toBe(pass);
    expect((await client.describeExecution(run)).output).toBe("{}");
    expect(
      (await client.getExecutionHistory(run)).events.length,
    ).toBeGreaterThan(0);
    await update({
      ...id,
      definition: pass,
      encryptionConfiguration: { type: "AWS_OWNED_KEY" },
    });
    const switched = await until(
      read,
      (x) => x.encryptionConfiguration?.type === "AWS_OWNED_KEY",
    );
    expect(switched).not.toHaveProperty("encryptionConfiguration.kmsKeyId");
    expect(switched).not.toHaveProperty(
      "encryptionConfiguration.kmsDataKeyReusePeriodSeconds",
    );
    expect(
      (await client.describeStateMachine(version)).encryptionConfiguration,
    ).toMatchObject({ ...config, kmsDataKeyReusePeriodSeconds: 60 });
    expect(
      (await client.describeStateMachineForExecution(run))
        .encryptionConfiguration,
    ).toMatchObject({ ...config, kmsDataKeyReusePeriodSeconds: 60 });
    // A principal that has already read this version can reuse its data key.
    const fresh = await caller([
      {
        Effect: "Allow",
        Action: "states:DescribeStateMachine",
        Resource: stateMachineArn,
      },
      { Effect: "Allow", Action: "kms:Decrypt", Resource: key.keyArn },
    ]);
    expect(
      (await authorized(() => fresh.describeStateMachine(id))).definition,
    ).toBe(pass);
    try {
      await key.disable();
      const unavailable = await until(
        () =>
          fresh.describeStateMachine(version).then(
            () => undefined,
            (error: unknown) => error,
          ),
        Boolean,
        120_000,
        2500,
      );
      expectError(unavailable, AwsPreconditionError, {
        code: "KmsInvalidStateException",
        status: 400,
      });
      expect(unavailable).toMatchObject({ cause: { kmsKeyState: "DISABLED" } });
      expect((await reader.describeStateMachine(id)).definition).toBe(pass);
      expect(
        (
          await fresh.describeStateMachine({
            ...version,
            includedData: "METADATA_ONLY",
          })
        ).definition,
      ).toBe("{}");
    } finally {
      await key.enable();
    }
    // Step Functions can still report a disabled key after KMS reports Enabled.
    const recovered = await until(
      async () => {
        try {
          return await fresh.describeStateMachine(version);
        } catch (error) {
          if (
            error instanceof AwsPreconditionError &&
            error.code === "KmsInvalidStateException"
          )
            return undefined;
          throw error;
        }
      },
      Boolean,
      360_000,
      5_000,
    );
    expect(recovered?.definition).toBe(pass);
  },
);
