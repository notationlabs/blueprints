import { matchError } from "@notation/blueprints-core";
import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  stateMachineArn as arn,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  aliasGone,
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
  route,
  until,
} from "../helpers.ts";

const { role, machine, update, alias } = resources();
async function pair() {
  const { stateMachineArn, stateMachineVersionArn } = await machine(
    await role(),
    { publish: true },
  );
  const next = await update({
    stateMachineArn,
    definition: fail,
    publish: true,
  });
  return {
    stateMachineArn,
    one: stateMachineVersionArn!,
    two: next.stateMachineVersionArn!,
  };
}

test("An alias belongs to the target machine and creation is idempotent only with matching settings", async () => {
  const { stateMachineArn, one, two } = await pair();
  const input = { name: "live", routingConfiguration: [route(one)] };
  const { stateMachineAliasArn, creationDate } = await alias(input);
  const id = { stateMachineAliasArn };
  expect(stateMachineAliasArn).toBe(stateMachineArn + ":live");
  const read = await client.describeStateMachineAlias(id);
  expect(read).toMatchObject({ ...input, ...id, creationDate });
  expect(read).not.toHaveProperty("description");
  expect(read).not.toHaveProperty("updateDate");
  expect(await alias(input)).toMatchObject({ ...id, creationDate });
  for (const change of [
    { description: "different" },
    { routingConfiguration: [route(two)] },
  ]) {
    const duplicate = await failure(alias({ ...input, ...change }));
    expectError(duplicate, AwsAlreadyExistsError, {
      code: "ConflictException",
      status: 400,
      message:
        "Failed to create alias because an alias with the same name and a different routing configuration already exists.",
    });
    expect(matchError(duplicate)).toMatchObject({ kind: "already exists" });
  }
  const other = await machine(await role(), { publish: true });
  const independent = await alias({
    ...input,
    routingConfiguration: [route(other.stateMachineVersionArn!)],
  });
  expect(independent.stateMachineAliasArn).toBe(
    other.stateMachineArn + ":live",
  );
  expect(await client.describeStateMachineAlias(id)).toMatchObject({
    ...input,
    creationDate,
  });
  await client.deleteStateMachineAlias(id);
  await aliasGone(stateMachineAliasArn);
  await missing(client.describeStateMachineAlias(id), "ResourceNotFound");
  await missing(
    client.updateStateMachineAlias({ ...id, description: "after" }),
    "ResourceNotFound",
  );
  await client.deleteStateMachineAlias(id);
  expect(
    (await client.describeStateMachine({ stateMachineArn: one }))
      .stateMachineArn,
  ).toBe(one);
  expect(
    (
      await client.describeStateMachineAlias({
        stateMachineAliasArn: independent.stateMachineAliasArn,
      })
    ).name,
  ).toBe("live");
});

test("Alias updates retain omitted fields, replace routes and accept an empty description", async () => {
  const { one, two } = await pair();
  const input = {
    name: "prod",
    description: "initial",
    routingConfiguration: [route(one)],
  };
  const { stateMachineAliasArn, creationDate } = await alias(input);
  const id = { stateMachineAliasArn };
  const read = () => client.describeStateMachineAlias(id);
  await invalid(
    client.updateStateMachineAlias(id as never),
    "ValidationException",
    "Either description or routing configuration must be specified",
  );
  const description = "second";
  const { updateDate } = await client.updateStateMachineAlias({
    ...id,
    description,
  });
  expect(updateDate!.getTime()).toBeGreaterThan(creationDate.getTime());
  const changed = await until(read, (x) => x.description === description);
  expect(changed).toMatchObject({
    ...input,
    ...id,
    description,
    creationDate,
    updateDate,
  });
  expect(
    await client.updateStateMachineAlias({ ...id, description }),
  ).toMatchObject({ updateDate });
  for (const routingConfiguration of [
    [route(one, 30), route(two, 70)],
    [route(one, 0), route(two)],
    [route(two)],
  ]) {
    const changed = await client.updateStateMachineAlias({
      ...id,
      routingConfiguration,
    });
    const now = await until(
      read,
      (x) => x.updateDate?.getTime() === changed.updateDate!.getTime(),
    );
    expect(now).toMatchObject({
      name: input.name,
      ...id,
      creationDate,
      description,
    });
    expect(now.routingConfiguration).toHaveLength(routingConfiguration.length);
    expect(now.routingConfiguration).toEqual(
      expect.arrayContaining(routingConfiguration),
    );
  }
  const cleared = await client.updateStateMachineAlias({
    ...id,
    description: "",
  });
  const after = await until(
    read,
    (x) => x.updateDate?.getTime() === cleared.updateDate!.getTime(),
  );
  expect(after.routingConfiguration).toEqual([route(two)]);
  expect(after.description).toBe("");
});

test("List pages are newest first and a version filter finds every alias that routes to it", async () => {
  const { stateMachineArn, one, two } = await pair();
  const id = { stateMachineArn };
  const first = await alias({
    name: "green",
    routingConfiguration: [route(one)],
  });
  const second = await alias({
    name: "blue",
    routingConfiguration: [route(one, 10), route(two, 90)],
  });
  const summary = ({ stateMachineAliasArn, creationDate }: typeof first) => ({
    stateMachineAliasArn,
    creationDate,
  });
  const list = (parent: string) =>
    client.listStateMachineAliases({ stateMachineArn: parent, maxResults: 0 });
  const both = [summary(second), summary(first)];
  expect(
    (
      await until(
        () => list(stateMachineArn),
        (p) => p.stateMachineAliases.length === 2,
      )
    ).stateMachineAliases,
  ).toEqual(both);
  expect((await list(one)).stateMachineAliases).toEqual(both);
  expect((await list(two)).stateMachineAliases).toEqual([summary(second)]);
  const page = await client.listStateMachineAliases({ ...id, maxResults: 1 });
  expect(page.stateMachineAliases).toEqual([summary(second)]);
  expect(page.nextToken).toEqual(expect.any(String));
  const next = await client.listStateMachineAliases({
    ...id,
    maxResults: 1,
    nextToken: page.nextToken,
  });
  expect(next.stateMachineAliases).toEqual([summary(first)]);
  expect(next).not.toHaveProperty("nextToken");
  await badToken(
    client.listStateMachineAliases({ ...id, nextToken: "invalid" }),
  );
  for (const maxResults of [-1, 1001])
    await invalid(
      client.listStateMachineAliases({ ...id, maxResults }),
      "ValidationException",
    );
  await missing(list(stateMachineArn + ":99"), "ResourceNotFound");
  await invalid(list(first.stateMachineAliasArn), "InvalidArn");
});

test("Both routing setters validate the number, kind, parent and weight of their targets", async () => {
  const { stateMachineArn, one, two } = await pair();
  const third = await update({
    stateMachineArn,
    definition: pass,
    publish: true,
  });
  const three = third.stateMachineVersionArn!;
  expect(new Set([one, two, three]).size).toBe(3);
  const other = (await machine(await role(), { publish: true }))
    .stateMachineVersionArn!;
  const input = { name: "live", routingConfiguration: [route(one)] };
  const { stateMachineAliasArn } = await alias(input);
  for (const send of [
    (routingConfiguration: ReturnType<typeof route>[]) =>
      alias({ name: "new", routingConfiguration }),
    (routingConfiguration: ReturnType<typeof route>[]) =>
      client.updateStateMachineAlias({
        stateMachineAliasArn,
        routingConfiguration,
      }),
  ]) {
    for (const routes of [
      [],
      [route(one, 30), route(two, 30), route(three, 40)],
      [route(one, -1)],
      [route(one, 101)],
    ]) {
      await invalid(send(routes), "ValidationException");
    }
    await required(
      send([{ weight: 100 } as never]),
      "routingConfiguration.1.member.stateMachineVersionArn",
    );
    for (const [routes, message] of [
      [
        [route(one, 50)],
        "Sum of routing configuration weights must equal 100. Received: [50]",
      ],
      [
        [route(one), route(two, 1)],
        "Sum of routing configuration weights must equal 100. Received: [100, 1]",
      ],
      [
        [route(one, 50), route(one, 50)],
        "Routing configuration must contain distinct state machine version ARNs. Received: [{versions}]",
      ],
      [
        [route(stateMachineArn)],
        "Routing configuration must contain state machine version ARNs. Received: [{versions}]",
      ],
      [
        [route(stateMachineAliasArn)],
        "Routing configuration must contain state machine version ARNs. Received: [{versions}]",
      ],
    ] as const) {
      const err = await invalid(
        send([...routes]),
        "ValidationException",
        message,
      );
      expect(err.cause).toMatchObject({
        reason: "INVALID_ROUTING_CONFIGURATION",
      });
    }
    await missing(send([route(stateMachineArn + ":99")]), "ResourceNotFound");
    await invalid(
      send([route(one, 50), route(other, 50)]),
      "ValidationException",
    );
  }
  await missing(
    client.updateStateMachineAlias({
      stateMachineAliasArn,
      routingConfiguration: [route(other)],
    }),
    "ResourceNotFound",
  );
  expect(
    await client.describeStateMachineAlias({ stateMachineAliasArn }),
  ).toMatchObject(input);
});

test("An omitted route weight contributes zero to the required sum", async () => {
  const { one, two } = await pair();
  const withoutWeight = { stateMachineVersionArn: two };
  await invalid(
    alias({ name: "single", routingConfiguration: [withoutWeight] }),
    "ValidationException",
    "Sum of routing configuration weights must equal 100. Received: [0]",
  );
  const { stateMachineAliasArn } = await alias({
    name: "split",
    routingConfiguration: [route(one), withoutWeight],
  });
  const read = () => client.describeStateMachineAlias({ stateMachineAliasArn });
  expect((await read()).routingConfiguration).toEqual(
    expect.arrayContaining([route(one), route(two, 0)]),
  );
  await invalid(
    client.updateStateMachineAlias({
      stateMachineAliasArn,
      routingConfiguration: [withoutWeight],
    }),
    "ValidationException",
    "Sum of routing configuration weights must equal 100. Received: [0]",
  );
  const changed = await client.updateStateMachineAlias({
    stateMachineAliasArn,
    routingConfiguration: [{ stateMachineVersionArn: one }, route(two)],
  });
  const now = await until(
    read,
    (x) => x.updateDate?.getTime() === changed.updateDate!.getTime(),
  );
  expect(now.routingConfiguration).toEqual(
    expect.arrayContaining([route(one, 0), route(two)]),
  );
});

test("Alias names need a non-digit and each call validates its required identifiers", async () => {
  const parent = await machine(await role(), { publish: true });
  const routingConfiguration = [route(parent.stateMachineVersionArn!)];
  for (const value of ["1", "bad!", "", "a".repeat(81)]) {
    await invalid(
      alias({ name: value, routingConfiguration }),
      "ValidationException",
    );
  }
  await required(alias({ routingConfiguration } as never), "name");
  await required(alias({ name: "new" } as never), "routingConfiguration");
  const { stateMachineAliasArn } = await alias({
    name: "test-_.1",
    routingConfiguration,
  });
  const description = "x".repeat(257);
  await invalid(
    alias({ name: "new", routingConfiguration, description }),
    "ValidationException",
  );
  await invalid(
    client.updateStateMachineAlias({ stateMachineAliasArn, description }),
    "ValidationException",
  );
  const missingParent = arn({ name: name(), region, account: await account() });
  await missing(
    client.listStateMachineAliases({ stateMachineArn: missingParent }),
    "StateMachineDoesNotExist",
  );
  await required(
    client.listStateMachineAliases({} as never),
    "stateMachineArn",
  );
  await invalid(
    client.listStateMachineAliases({ stateMachineArn: "invalid" }),
    "InvalidArn",
  );
  for (const call of [
    (stateMachineAliasArn: string) =>
      client.describeStateMachineAlias({ stateMachineAliasArn }),
    (stateMachineAliasArn: string) =>
      client.updateStateMachineAlias({
        stateMachineAliasArn,
        description: "new",
      }),
    (stateMachineAliasArn: string) =>
      client.deleteStateMachineAlias({ stateMachineAliasArn }),
  ]) {
    await required(call(undefined as never), "stateMachineAliasArn");
    await invalid(call("invalid"), "InvalidArn");
  }
});
