import { matchError } from "@notation/blueprints-core";
import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  execution,
  failure,
  machineGone,
  missing,
  pass,
  resources,
  route,
  until,
  wait,
} from "../helpers.ts";

const { role, machine, update, alias, start } = resources();

test("Even a zero-weight alias route prevents deletion until the route is removed", async () => {
  const { stateMachineArn, stateMachineVersionArn } = await machine(
    await role(),
    { publish: true },
  );
  const { stateMachineVersionArn: other } = await update({
    stateMachineArn,
    definition: wait,
    publish: true,
  });
  const { stateMachineAliasArn } = await alias({
    name: "live",
    routingConfiguration: [route(stateMachineVersionArn!, 0), route(other!)],
  });
  const id = { stateMachineVersionArn: stateMachineVersionArn! };
  const referenced = await failure(client.deleteStateMachineVersion(id));
  expectError(referenced, AwsPreconditionError, {
    code: "ConflictException",
    status: 400,
    message:
      "Version to be deleted must not be referenced by an alias. Current list of aliases referencing this version: [live]",
  });
  expect(matchError(referenced)).toMatchObject({
    kind: "refused",
    message:
      "Version to be deleted must not be referenced by an alias. Current list of aliases referencing this version: [{aliases}]",
  });
  const routingConfiguration = [route(other!)];
  await client.updateStateMachineAlias({
    stateMachineAliasArn,
    routingConfiguration,
  });
  await until(
    () => client.describeStateMachineAlias({ stateMachineAliasArn }),
    (a) => a.routingConfiguration.length === 1,
  );
  await client.deleteStateMachineVersion(id);
  await machineGone(id.stateMachineVersionArn);
  expect(
    (await client.describeStateMachineAlias({ stateMachineAliasArn }))
      .routingConfiguration,
  ).toEqual(routingConfiguration);
});

test(
  "Deleting a version preserves its running execution but prevents new starts",
  { tags: ["cost"] },
  async () => {
    const { stateMachineArn, stateMachineVersionArn } = await machine(
      await role(),
      { definition: wait, publish: true },
    );
    const target = { stateMachineArn: stateMachineVersionArn! };
    const { executionArn } = await start(target);
    await execution(executionArn, "RUNNING");
    await update({ stateMachineArn, definition: pass });
    await client.deleteStateMachineVersion({
      stateMachineVersionArn: target.stateMachineArn,
    });
    await machineGone(target.stateMachineArn);
    await missing(start(target), "StateMachineDoesNotExist");
    expect(await client.describeExecution({ executionArn })).toMatchObject({
      status: "RUNNING",
      stateMachineVersionArn,
      stateMachineArn,
    });
    expect(
      await client.describeStateMachineForExecution({ executionArn }),
    ).toMatchObject({ definition: wait, stateMachineArn });
    await client.stopExecution({ executionArn });
    await execution(executionArn, "ABORTED");
  },
);
