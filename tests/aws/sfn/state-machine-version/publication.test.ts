import { matchError } from "@notation/blueprints-core";
import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsPreconditionError,
  stateMachineArn as arn,
  versionForDescribe,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  badToken,
  client,
  fail,
  failure,
  invalid,
  machineGone,
  missing,
  name,
  pass,
  region,
  required,
  resources,
  until,
} from "../helpers.ts";

const { role, create, machine, publish, update } = resources();
const read = (stateMachineVersionArn: string) =>
  client.describeStateMachine({
    stateMachineArn: versionForDescribe({ stateMachineVersionArn }),
  });

test("Publication pins the revision, checks INITIAL and ignores a new description on replay", async () => {
  const input = { roleArn: await role(), name: name(), definition: pass };
  const { stateMachineArn } = await create(input);
  const id = { stateMachineArn };
  const description = "first";
  const first = await publish({ ...id, description, revisionId: "INITIAL" });
  const snapshot = await read(first.stateMachineVersionArn);
  expect(first.stateMachineVersionArn).toBe(stateMachineArn + ":1");
  expect(snapshot).toMatchObject({
    ...input,
    description,
    stateMachineArn: first.stateMachineVersionArn,
    creationDate: first.creationDate,
    type: "STANDARD",
    status: "ACTIVE",
    encryptionConfiguration: { type: "AWS_OWNED_KEY" },
    loggingConfiguration: { level: "OFF", includeExecutionData: false },
    tracingConfiguration: { enabled: false },
  });
  expect(snapshot).not.toHaveProperty("revisionId");
  for (const request of [
    id,
    { ...id, description: "ignored" },
    { ...id, revisionId: "INITIAL", description },
  ]) {
    const repeated = await publish(request);
    expect(repeated.stateMachineVersionArn).toBe(first.stateMachineVersionArn);
    expect(repeated.creationDate).toEqual(first.creationDate);
  }
  expect((await read(first.stateMachineVersionArn)).description).toBe(
    description,
  );
  const current = await client.describeStateMachine(id);
  expect(current).not.toHaveProperty("description");
  expect(current).not.toHaveProperty("revisionId");
  const roleArn = await role();
  const changes = {
    roleArn,
    definition: fail,
    tracingConfiguration: { enabled: true },
    loggingConfiguration: { level: "OFF", includeExecutionData: true },
  } as const;
  const { revisionId } = await update({ ...id, ...changes });
  expect(revisionId).toEqual(expect.any(String));
  for (const stale of ["INITIAL", "wrong"]) {
    const outdated = await failure(publish({ ...id, revisionId: stale }));
    expectError(outdated, AwsPreconditionError, {
      status: 400,
      code: "ConflictException",
      message:
        "Failed to publish the State Machine version for revision " +
        stale +
        ". The current State Machine revision is " +
        revisionId +
        ".",
    });
    expect(matchError(outdated)).toMatchObject({
      kind: "refused",
      message:
        "Failed to publish the State Machine version for revision {revisionId}. The current State Machine revision is {currentRevisionId}.",
    });
  }
  const second = await publish({ ...id, revisionId });
  expect(second.stateMachineVersionArn).toBe(stateMachineArn + ":2");
  const newer = await read(second.stateMachineVersionArn);
  expect(newer).toMatchObject({
    ...changes,
    stateMachineArn: second.stateMachineVersionArn,
    revisionId,
    creationDate: second.creationDate,
  });
  expect(newer).not.toHaveProperty("description");
  expect(await read(first.stateMachineVersionArn)).toMatchObject({
    ...input,
    description,
    creationDate: first.creationDate,
    tracingConfiguration: { enabled: false },
    loggingConfiguration: { level: "OFF", includeExecutionData: false },
  });
  expect(
    (
      await client.describeStateMachine({
        stateMachineArn: second.stateMachineVersionArn,
        includedData: "METADATA_ONLY",
      })
    ).definition,
  ).toBe("{}");
});

test("Create and update publish versions alongside changes and reuse the published revision", async () => {
  const input = {
    name: name(),
    roleArn: await role(),
    definition: pass,
    publish: true,
    versionDescription: "first",
  };
  const { stateMachineArn, stateMachineVersionArn, creationDate } =
    await create(input);
  const id = { stateMachineArn };
  expect(stateMachineVersionArn).toBe(stateMachineArn + ":1");
  expect(await create(input)).toMatchObject({
    ...id,
    stateMachineVersionArn,
    creationDate,
  });
  expect(await read(stateMachineVersionArn!)).toMatchObject({
    creationDate,
    description: input.versionDescription,
  });
  for (const change of [
    { versionDescription: "second" },
    { publish: false, versionDescription: undefined },
  ]) {
    expectError(
      await failure(create({ ...input, ...change })),
      AwsAlreadyExistsError,
      { code: "StateMachineAlreadyExists", status: 400 },
    );
  }
  const next = {
    ...id,
    publish: true,
    definition: fail,
    versionDescription: "second",
  };
  const changed = await update(next);
  expect(changed.stateMachineVersionArn).toBe(stateMachineArn + ":2");
  expect(changed.revisionId).toEqual(expect.any(String));
  expect(await read(changed.stateMachineVersionArn!)).toMatchObject({
    description: next.versionDescription,
    definition: fail,
    revisionId: changed.revisionId,
    creationDate: changed.updateDate,
  });
  const again = await update(next);
  expect(again).toMatchObject({
    stateMachineVersionArn: changed.stateMachineVersionArn,
    updateDate: changed.updateDate,
    revisionId: changed.revisionId,
  });
  expect(await publish(id)).toMatchObject({
    stateMachineVersionArn: changed.stateMachineVersionArn,
    creationDate: changed.updateDate,
  });
  const noPublish = await update({ ...id, definition: pass, publish: false });
  expect(noPublish).not.toHaveProperty("stateMachineVersionArn");
  expect(
    (await client.listStateMachineVersions(id)).stateMachineVersions,
  ).toHaveLength(2);
  const later = await update({ ...id, definition: pass, publish: true });
  expect(later).toMatchObject({
    revisionId: noPublish.revisionId,
    updateDate: noPublish.updateDate,
    stateMachineVersionArn: stateMachineArn + ":3",
  });
});

test("Version lists page newest first and deletion leaves a gap when the revision is published again", async () => {
  const { stateMachineArn } = await machine(await role());
  const id = { stateMachineArn };
  expect(
    (await client.listStateMachineVersions(id)).stateMachineVersions,
  ).toEqual([]);
  const first = await publish(id);
  await update({ ...id, definition: fail });
  const second = await publish(id);
  const summary = ({ stateMachineVersionArn, creationDate }: typeof first) => ({
    stateMachineVersionArn,
    creationDate,
  });
  const list = () => client.listStateMachineVersions({ ...id, maxResults: 0 });
  const all = await until(list, (p) => p.stateMachineVersions.length === 2);
  expect(all.stateMachineVersions).toEqual([summary(second), summary(first)]);
  const page = await client.listStateMachineVersions({ ...id, maxResults: 1 });
  expect(page.stateMachineVersions).toEqual([summary(second)]);
  expect(page.nextToken).toEqual(expect.any(String));
  const last = await client.listStateMachineVersions({
    ...id,
    maxResults: 1,
    nextToken: page.nextToken,
  });
  expect(last.stateMachineVersions).toEqual([summary(first)]);
  expect(last).not.toHaveProperty("nextToken");
  await badToken(
    client.listStateMachineVersions({ ...id, nextToken: "invalid" }),
  );
  for (const maxResults of [-1, 1001])
    await invalid(
      client.listStateMachineVersions({ ...id, maxResults }),
      "ValidationException",
    );
  const { stateMachineVersionArn } = second;
  await client.deleteStateMachineVersion({ stateMachineVersionArn });
  await machineGone(stateMachineVersionArn);
  await missing(read(stateMachineVersionArn), "StateMachineDoesNotExist");
  await client.deleteStateMachineVersion({ stateMachineVersionArn });
  expect(
    (await until(list, (x) => x.stateMachineVersions.length === 1))
      .stateMachineVersions,
  ).toEqual([summary(first)]);
  const later = await publish(id);
  expect(later.stateMachineVersionArn).toBe(stateMachineArn + ":3");
  expect((await read(later.stateMachineVersionArn)).definition).toBe(fail);
});

test("Publishing needs an existing unqualified parent but an absent parent lists no versions", async () => {
  const stateMachineArn = arn({
    region,
    name: name(),
    account: await account(),
  });
  const id = { stateMachineArn };
  expect(
    (await client.listStateMachineVersions(id)).stateMachineVersions,
  ).toEqual([]);
  await missing(publish(id), "StateMachineDoesNotExist");
  await client.deleteStateMachineVersion({
    stateMachineVersionArn: stateMachineArn + ":1",
  });
  for (const call of [
    (stateMachineArn: string) => publish({ stateMachineArn }),
    (stateMachineArn: string) =>
      client.listStateMachineVersions({ stateMachineArn }),
  ]) {
    await required(call(undefined as never), "stateMachineArn");
    await invalid(call("invalid"), "InvalidArn");
  }
  await required(
    client.deleteStateMachineVersion({} as never),
    "stateMachineVersionArn",
  );
  await invalid(
    client.deleteStateMachineVersion({ stateMachineVersionArn: "invalid" }),
    "InvalidArn",
  );
  const current = await machine(await role(), { publish: true });
  await invalid(
    publish({
      stateMachineArn: current.stateMachineArn,
      description: "x".repeat(257),
    }),
    "ValidationException",
  );
  for (const qualifier of [
    current.stateMachineVersionArn!,
    current.stateMachineArn + ":live",
  ]) {
    await invalid(
      publish({ stateMachineArn: qualifier }),
      "InvalidArn",
      "State machine ARN must not have a qualifier suffix: {arn}",
    );
    expect(
      (await client.listStateMachineVersions({ stateMachineArn: qualifier }))
        .stateMachineVersions,
    ).toEqual([]);
  }
});
