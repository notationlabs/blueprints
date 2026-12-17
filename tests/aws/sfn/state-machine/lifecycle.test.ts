import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  stateMachineArn as arn,
  type CreateStateMachineInput,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  badToken,
  client,
  fail,
  failure,
  invalid,
  missing,
  name,
  pass,
  region,
  required,
  resources,
  tags,
  until,
} from "../helpers.ts";

const { role, create, update, machine } = resources();

async function duplicate(request: CreateStateMachineInput) {
  expectError(await failure(create(request)), AwsAlreadyExistsError, {
    code: "StateMachineAlreadyExists",
    status: 400,
  });
}

test("The initial revision has Standard defaults and the ARN contains the exact name", async () => {
  const input = { name: name(), definition: pass, roleArn: await role() };
  const created = await create(input);
  const { stateMachineArn, creationDate } = created;
  const id = { stateMachineArn };
  expect(stateMachineArn).toBe(
    arn({ name: input.name, region, account: await account() }),
  );
  expect(creationDate).toBeInstanceOf(Date);
  expect(created).not.toHaveProperty("stateMachineVersionArn");
  const defaults = {
    type: "STANDARD",
    loggingConfiguration: { level: "OFF", includeExecutionData: false },
    tracingConfiguration: { enabled: false },
    encryptionConfiguration: { type: "AWS_OWNED_KEY" },
  } as const;
  const read = await client.describeStateMachine(id);
  expect(read).toMatchObject({
    ...input,
    ...defaults,
    ...id,
    creationDate,
    status: "ACTIVE",
  });
  for (const key of [
    "tags",
    "label",
    "revisionId",
    "description",
    "updateDate",
    "variableReferences",
    "loggingConfiguration.destinations",
    "encryptionConfiguration.kmsKeyId",
    "encryptionConfiguration.kmsDataKeyReusePeriodSeconds",
  ]) {
    expect(read).not.toHaveProperty(key);
  }
  expect(await tags(stateMachineArn)).toEqual([]);
  expect(
    await client.describeStateMachine({ ...id, includedData: "METADATA_ONLY" }),
  ).toMatchObject({
    ...id,
    ...defaults,
    roleArn: input.roleArn,
    definition: "{}",
  });
  expect(
    await client.describeStateMachine({ ...id, includedData: "ALL_DATA" }),
  ).toMatchObject(input);
  const noop = await update({ ...id, definition: pass });
  expect(noop.updateDate).toEqual(creationDate);
  expect(noop).not.toHaveProperty("revisionId");
  const again = await create({ ...input, ...defaults, publish: false });
  expect(again).toMatchObject({ ...id, creationDate });
  for (const change of [
    { definition: pass + " " },
    { type: "EXPRESS" },
    { publish: true },
    { tracingConfiguration: { enabled: true } },
    { loggingConfiguration: { level: "OFF", includeExecutionData: true } },
  ] as const)
    await duplicate({ ...input, ...change });
  expect(await client.describeStateMachine(id)).toMatchObject({
    ...input,
    ...defaults,
    creationDate,
  });
});

test("Create ignores a different role and tags on replay and compares against the live definition", async () => {
  const firstTags = [{ key: "a", value: "first" }];
  const input = { name: name(), definition: pass, roleArn: await role() };
  const { stateMachineArn, creationDate } = await create({
    ...input,
    tags: firstTags,
  });
  const id = { stateMachineArn };
  const nextRole = await role();
  for (const replay of [
    { ...input, roleArn: nextRole, tags: [{ key: "b", value: "again" }] },
    input,
  ]) {
    expect(await create(replay)).toMatchObject({ ...id, creationDate });
    expect(await client.describeStateMachine(id)).toMatchObject({
      ...input,
      creationDate,
    });
    expect(await tags(stateMachineArn)).toEqual(firstTags);
  }
  const changed = await update({ ...id, definition: fail });
  expect(changed.revisionId).toEqual(expect.any(String));
  await until(
    () => client.describeStateMachine(id),
    (x) => x.revisionId === changed.revisionId,
  );
  await duplicate(input);
  expect(await create({ ...input, definition: fail })).toMatchObject({
    ...id,
    creationDate,
  });
  expect(await client.describeStateMachine(id)).toMatchObject({
    ...input,
    definition: fail,
    creationDate,
    revisionId: changed.revisionId,
  });
});

test("Each setting can change alone, empty objects reset options and only changes advance the revision", async () => {
  const roleArn = await role();
  const { stateMachineArn, creationDate } = await machine(roleArn, {
    tags: [{ key: "k", value: "v" }],
  });
  const id = { stateMachineArn };
  const nextRole = await role();
  let snapshot = {
    ...id,
    roleArn,
    creationDate,
    definition: pass,
    type: "STANDARD",
    loggingConfiguration: { level: "OFF", includeExecutionData: false },
    tracingConfiguration: { enabled: false },
    encryptionConfiguration: { type: "AWS_OWNED_KEY" },
  };
  let previous: string | undefined;
  for (const [change, expected] of [
    [
      { tracingConfiguration: { enabled: true } },
      { tracingConfiguration: { enabled: true } },
    ],
    [
      { loggingConfiguration: { level: "OFF", includeExecutionData: true } },
      { loggingConfiguration: { level: "OFF", includeExecutionData: true } },
    ],
    [{ roleArn: nextRole }, { roleArn: nextRole }],
    [{ definition: fail }, { definition: fail }],
    [
      { loggingConfiguration: {} },
      { loggingConfiguration: { level: "OFF", includeExecutionData: false } },
    ],
    [
      { tracingConfiguration: {} },
      { tracingConfiguration: { enabled: false } },
    ],
  ] as const) {
    const request = { ...id, ...change };
    const { revisionId, updateDate } = await update(request);
    expect(revisionId).toEqual(expect.any(String));
    expect(revisionId).not.toEqual(previous);
    expect(updateDate.getTime()).toBeGreaterThan(creationDate.getTime());
    snapshot = { ...snapshot, ...expected };
    const read = await until(
      () => client.describeStateMachine(id),
      (x) => x.revisionId === revisionId,
    );
    expect(read).toMatchObject({ ...snapshot, revisionId });
    expect(await update(request)).toMatchObject({ revisionId, updateDate });
    previous = revisionId;
  }
  expect(await tags(stateMachineArn)).toEqual([{ key: "k", value: "v" }]);
  await client.tagResource({
    resourceArn: stateMachineArn,
    tags: [{ key: "k", value: "overwritten" }],
  });
  expect(await client.describeStateMachine(id)).toMatchObject({
    ...snapshot,
    revisionId: previous,
  });
  await client.untagResource({ resourceArn: stateMachineArn, tagKeys: ["k"] });
  expect(await client.describeStateMachine(id)).toMatchObject({
    ...snapshot,
    revisionId: previous,
  });
});

test("Update requires a workflow setting and an encryption change also requires the definition", async () => {
  const input = { roleArn: await role(), definition: pass, name: name() };
  const { stateMachineArn } = await create(input);
  const id = { stateMachineArn };
  for (const extra of [
    {},
    { publish: true },
    { publish: false },
    { versionDescription: "v1" },
  ]) {
    await invalid(
      update({ ...id, ...extra } as never),
      "MissingRequiredParameter",
      "Either the definition, the role ARN, the LoggingConfiguration, or the TracingConfiguration must be specified",
    );
  }
  for (const extra of [
    {},
    { roleArn: input.roleArn },
    { tracingConfiguration: { enabled: true } },
  ]) {
    await invalid(
      update({
        ...id,
        ...extra,
        encryptionConfiguration: { type: "AWS_OWNED_KEY" },
      } as never),
      "MissingRequiredParameter",
      "The definition must be specified when updating the EncryptionConfiguration",
    );
  }
  for (const publish of [undefined, false]) {
    const options = { publish, versionDescription: "unused" };
    const message = "Version description can only be set when publish is true";
    await invalid(
      create({ ...input, name: name(), ...options }),
      "ValidationException",
      message,
    );
    await invalid(
      update({ ...id, definition: fail, ...options }),
      "ValidationException",
      message,
    );
  }
  expect(await client.describeStateMachine(id)).toMatchObject(input);
  expect(
    (await client.listStateMachineVersions(id)).stateMachineVersions,
  ).toEqual([]);
});

test("A well formed role ARN is stored even when the IAM role does not exist", async () => {
  const fake = "arn:aws:iam::" + (await account()) + ":role/" + name();
  const { stateMachineArn } = await machine(fake);
  expect((await client.describeStateMachine({ stateMachineArn })).roleArn).toBe(
    fake,
  );
  const next = fake + "-next";
  await update({ stateMachineArn, roleArn: next });
  await until(
    () => client.describeStateMachine({ stateMachineArn }),
    (x) => x.roleArn === next,
  );
});

test("Create and update reject invalid workflow inputs without writing them", async () => {
  const roleArn = await role();
  const input = { name: name(), roleArn, definition: pass };
  await required(create({ roleArn, definition: pass } as never), "name");
  await required(create({ roleArn, name: input.name } as never), "definition");
  await required(
    create({ definition: pass, name: input.name } as never),
    "roleArn",
  );
  await invalid(
    create({ ...input, type: "other" } as never),
    "ValidationException",
  );
  await invalid(create({ ...input, name: input.name + "?" }), "InvalidName");
  await invalid(create({ ...input, name: "" }), "ValidationException");
  await invalid(
    create({ ...input, name: "n".repeat(81) }),
    "ValidationException",
  );
  const { stateMachineArn } = await create(input);
  for (const [extra, code] of [
    [{ definition: "{}" }, "InvalidDefinition"],
    [{ definition: "not JSON" }, "InvalidDefinition"],
    [{ roleArn: "not-an-arn" }, "InvalidArn"],
  ] as const) {
    await invalid(create({ ...input, ...extra, name: name() }), code);
    await invalid(update({ stateMachineArn, ...extra }), code);
  }
  const read = await client.describeStateMachine({ stateMachineArn });
  expect(read).toMatchObject(input);
  expect(read).not.toHaveProperty("revisionId");
});

test("List returns summaries across pages and rejects invalid page bounds and tokens", async () => {
  const roleArn = await role();
  const a = await machine(roleArn);
  const b = await machine(roleArn, { type: "EXPRESS" });
  const list = () => client.listStateMachines({ maxResults: 0 });
  const { stateMachines } = await until(list, (p) =>
    [a, b].every((y) =>
      p.stateMachines.some((x) => x.stateMachineArn === y.stateMachineArn),
    ),
  );
  for (const [created, type] of [
    [a, "STANDARD"],
    [b, "EXPRESS"],
  ] as const) {
    const { stateMachineArn, creationDate } = created;
    expect(stateMachines).toContainEqual({
      stateMachineArn,
      creationDate,
      type,
      name: stateMachineArn.split(":").at(-1),
    });
  }
  const first = await client.listStateMachines({ maxResults: 1 });
  expect(first.stateMachines).toHaveLength(1);
  expect(first.nextToken).toEqual(expect.any(String));
  const second = await client.listStateMachines({
    maxResults: 1,
    nextToken: first.nextToken,
  });
  expect(second.stateMachines).toHaveLength(1);
  expect(second.stateMachines[0].stateMachineArn).not.toBe(
    first.stateMachines[0].stateMachineArn,
  );
  await badToken(client.listStateMachines({ nextToken: "invalid" }));
  for (const maxResults of [-1, 1001])
    await invalid(
      client.listStateMachines({ maxResults }),
      "ValidationException",
    );
});

test("Absent and malformed machine ARNs have different errors and deleting an absent machine succeeds", async () => {
  const id = {
    stateMachineArn: arn({ name: name(), region, account: await account() }),
  };
  await missing(client.describeStateMachine(id), "StateMachineDoesNotExist");
  await missing(
    update({ ...id, definition: pass }),
    "StateMachineDoesNotExist",
  );
  await client.deleteStateMachine(id);
  for (const call of [
    (stateMachineArn: string) =>
      client.describeStateMachine({ stateMachineArn }),
    (stateMachineArn: string) => client.deleteStateMachine({ stateMachineArn }),
    (stateMachineArn: string) => update({ stateMachineArn, definition: pass }),
  ]) {
    await invalid(call("invalid"), "InvalidArn");
    await required(call(undefined as never), "stateMachineArn");
  }
});
