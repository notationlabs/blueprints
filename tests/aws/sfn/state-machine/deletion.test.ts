import { expect, test } from "vitest";
import { AwsUnavailableError } from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  aliasGone,
  client,
  execution,
  executionGone,
  failure,
  machineGone,
  missing,
  name,
  resources,
  stateMachineSummaries,
  tags,
  until,
} from "../helpers.ts";

const { role, create, alias, start, update, publish } = resources();

async function refusedDuringDeletion(request: Promise<unknown>) {
  expectError(await failure(request), AwsUnavailableError, {
    code: "StateMachineDeleting",
    status: 400,
  });
}

test(
  "Deletion rejects changes and starts, removes versions and aliases, then frees the name",
  { tags: ["cost"] },
  async () => {
    const input = {
      name: name(),
      roleArn: await role(),
      publish: true,
      tags: [{ key: "owner", value: "test" }],
      definition: JSON.stringify({
        StartAt: "Wait",
        States: {
          Wait: { Type: "Wait", Seconds: 60, Next: "Done" },
          Done: { Type: "Succeed" },
        },
      }),
    };
    const created = await create(input);
    const { stateMachineArn, stateMachineVersionArn } = created;
    const id = { stateMachineArn };
    const routingConfiguration = [
      { stateMachineVersionArn: stateMachineVersionArn!, weight: 100 },
    ];
    const { stateMachineAliasArn } = await alias({
      name: "blue",
      routingConfiguration,
    });
    const { executionArn } = await start({
      stateMachineArn: stateMachineAliasArn,
    });
    await execution(executionArn, "RUNNING");
    await until(
      () => client.getExecutionHistory({ executionArn }),
      (h) => h.events.some((ev) => ev.type === "WaitStateEntered"),
    );
    await client.deleteStateMachine(id);
    expect(await client.describeStateMachine(id)).toMatchObject({
      ...id,
      status: "DELETING",
      creationDate: created.creationDate,
    });
    expect(await stateMachineSummaries(stateMachineArn)).toContainEqual(
      expect.objectContaining(id),
    );
    expect(await tags(stateMachineArn)).toMatchObject(input.tags);
    expect(await update({ ...id, definition: input.definition })).toMatchObject(
      { updateDate: created.creationDate },
    );
    await refusedDuringDeletion(create(input));
    await refusedDuringDeletion(
      update({ ...id, definition: input.definition + " " }),
    );
    await refusedDuringDeletion(publish(id));
    await refusedDuringDeletion(start(id));
    await refusedDuringDeletion(alias({ name: "green", routingConfiguration }));
    await refusedDuringDeletion(
      client.updateStateMachineAlias({
        stateMachineAliasArn,
        description: "Updated during deletion",
      }),
    );
    const current = await client.describeStateMachineAlias({
      stateMachineAliasArn,
    });
    expect(current.routingConfiguration).toEqual(routingConfiguration);
    expect(current).not.toHaveProperty("description");
    for (const parent of [stateMachineArn, stateMachineVersionArn!]) {
      const listed = await client.listStateMachineAliases({
        stateMachineArn: parent,
      });
      expect(listed.stateMachineAliases).toEqual([
        expect.objectContaining({ stateMachineAliasArn }),
      ]);
    }
    expect((await client.describeStateMachine(id)).status).toBe("DELETING");
    await client.deleteStateMachine(id);
    await client.stopExecution({ executionArn });
    await machineGone(stateMachineArn);
    await machineGone(stateMachineVersionArn!);
    await aliasGone(stateMachineAliasArn);
    await executionGone(executionArn);
    await missing(client.describeStateMachine(id), "StateMachineDoesNotExist");
    await missing(
      client.describeStateMachine({ stateMachineArn: stateMachineVersionArn! }),
      "StateMachineDoesNotExist",
    );
    await missing(
      client.describeStateMachineAlias({ stateMachineAliasArn }),
      "ResourceNotFound",
    );
    await client.deleteStateMachineAlias({ stateMachineAliasArn });
    await missing(
      client.describeExecution({ executionArn }),
      "ExecutionDoesNotExist",
    );
    const replacement = await create({ ...input, publish: false, tags: [] });
    expect(replacement.stateMachineArn).toBe(stateMachineArn);
    expect(replacement.creationDate.getTime()).toBeGreaterThan(
      created.creationDate.getTime(),
    );
    expect(await tags(stateMachineArn)).toEqual([]);
    expect(
      (await client.listStateMachineVersions(id)).stateMachineVersions,
    ).toEqual([]);
    expect(
      (await client.listStateMachineAliases(id)).stateMachineAliases,
    ).toEqual([]);
    expect((await client.listExecutions(id)).executions).toEqual([]);
    await missing(
      client.describeExecution({ executionArn }),
      "ExecutionDoesNotExist",
    );
  },
);
