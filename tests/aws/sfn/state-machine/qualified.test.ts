import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { mapStateArn } from "../../../../blueprints/aws/sfn/index.ts";
import {
  account,
  client,
  fail,
  invalid,
  missing,
  pass,
  region,
  resources,
  route,
} from "../helpers.ts";

const { machine, role, alias, update, start, publish } = resources();

test("Describe accepts a version but not an alias and machine writes never edit either target", async () => {
  const created = await machine(await role(), { publish: true });
  const version = created.stateMachineVersionArn!;
  const routingConfiguration = [route(version)];
  const { stateMachineAliasArn } = await alias({
    name: "live",
    routingConfiguration,
  });
  await invalid(
    client.describeStateMachine({ stateMachineArn: stateMachineAliasArn }),
    "InvalidArn",
    "Invalid State Machine version ARN was specified for the resource: {arn}",
  );
  for (const stateMachineArn of [stateMachineAliasArn, version]) {
    await missing(
      update({ stateMachineArn, definition: fail }),
      "StateMachineDoesNotExist",
    );
    await client.deleteStateMachine({ stateMachineArn });
  }
  for (const delay of [0, 3000, 7000]) {
    await sleep(delay);
    for (const stateMachineArn of [version, created.stateMachineArn]) {
      expect(
        await client.describeStateMachine({ stateMachineArn }),
      ).toMatchObject({
        definition: pass,
        stateMachineArn,
        status: "ACTIVE",
      });
    }
    expect(
      await client.describeStateMachineAlias({ stateMachineAliasArn }),
    ).toMatchObject({ routingConfiguration });
  }
});

test(
  "A labelled ARN reads the Map processor even with metadata only and cannot start or change the parent",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const child = {
      StartAt: "Run",
      States: { Run: { Type: "Pass", End: true } },
    };
    const definition = JSON.stringify({
      StartAt: "Map",
      States: {
        Map: {
          Type: "Map",
          Label: "Orders",
          ItemProcessor: {
            ProcessorConfig: { Mode: "DISTRIBUTED", ExecutionType: "STANDARD" },
            ...child,
          },
          End: true,
        },
      },
    });
    const created = await machine(roleArn, { definition, publish: true });
    const { stateMachineAliasArn } = await alias({
      name: "blue",
      routingConfiguration: [route(created.stateMachineVersionArn!)],
    });
    const stateMachineArn = mapStateArn({
      account: await account(),
      region,
      name: created.stateMachineArn.split(":").at(-1)!,
      label: "Orders",
    });
    expect(stateMachineArn).toBe(created.stateMachineArn + "/Orders");
    const id = { stateMachineArn };
    for (const includedData of [undefined, "METADATA_ONLY"] as const) {
      const read = await client.describeStateMachine({ ...id, includedData });
      expect(read).toMatchObject({
        stateMachineArn,
        roleArn,
        name: created.stateMachineArn.split(":").at(-1),
        label: "Orders",
        type: "STANDARD",
      });
      expect(JSON.parse(read.definition)).toEqual(child);
    }
    const absent = { stateMachineArn: created.stateMachineArn + "/Missing" };
    await missing(
      client.describeStateMachine(absent),
      "StateMachineDoesNotExist",
    );
    for (const request of [
      () => update({ ...id, definition: fail }),
      () => client.deleteStateMachine(id),
      () => start(id),
      () => client.listExecutions(id),
    ]) {
      const error = await invalid(
        request(),
        "ValidationException",
        "Labeled State Machine ARNs are not supported for this API",
      );
      expect(error.cause).toMatchObject({
        reason: "API_DOES_NOT_SUPPORT_LABELED_ARNS",
      });
    }
    expect(
      (await client.listStateMachineVersions(id)).stateMachineVersions,
    ).toEqual([]);
    expect(
      (await client.listStateMachineAliases(id)).stateMachineAliases,
    ).toMatchObject([{ stateMachineAliasArn }]);
    await missing(publish(id), "StateMachineDoesNotExist");
    expect(
      (
        await client.describeStateMachine({
          stateMachineArn: created.stateMachineArn,
        })
      ).definition,
    ).toBe(definition);
  },
);
