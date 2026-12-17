import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import {
  AwsPermissionError,
  StepFunctions,
  stateMachineArn as arn,
} from "../../../../blueprints/aws/sfn/index.ts";
import { matchError } from "@notation/blueprints-core";
import { expectError } from "../../../helpers.ts";
import {
  account,
  authorized,
  badToken,
  client,
  definition,
  execution,
  fail,
  failure,
  name,
  pass,
  region,
  resources,
  route,
  until,
} from "../helpers.ts";

const { caller, role, create, activity, update, start } = resources();

async function denied(call: Promise<unknown>, action: string) {
  const error = await failure(call);
  expectError(error, AwsPermissionError, {
    code: "AccessDeniedException",
    status: 400,
  });
  expect(matchError(error)).toMatchObject({ kind: "permission" });
  expect(error.message).toContain(action);
}

test(
  "A caller with no Step Functions permissions is denied every action with valid inputs",
  { tags: ["cost"] },
  async () => {
    const restricted = await caller();
    const roleArn = await role();
    const prefix = "arn:aws:states:" + region + ":" + (await account()) + ":";
    const n = name();
    const stateMachineArn = prefix + "stateMachine:" + n;
    const machine = { stateMachineArn };
    const registration = { activityArn: prefix + "activity:" + n };
    const run = { executionArn: prefix + "execution:" + n + ":test" };
    const map = {
      mapRunArn: prefix + "mapRun:" + n + "/Orders:" + randomUUID(),
    };
    const stateMachineVersionArn = stateMachineArn + ":1";
    const alias = { stateMachineAliasArn: stateMachineArn + ":test" };
    const routes = { routingConfiguration: [route(stateMachineVersionArn)] };
    const resourceArn = stateMachineArn;
    await until(
      () => failure(restricted.listStateMachines({})),
      (error) => error.code !== "UnrecognizedClientException",
    );
    // The callback APIs validate the token before checking permissions.
    for (const request of [
      () => restricted.sendTaskHeartbeat({ taskToken: "invalid" }),
      () => restricted.sendTaskFailure({ taskToken: "invalid" }),
      () => restricted.sendTaskSuccess({ taskToken: "invalid", output: "{}" }),
    ])
      await badToken(request());
    const { activityArn } = await activity();
    const workflow = await create({
      name: name(),
      roleArn,
      definition: definition({
        Type: "Task",
        Resource: activityArn,
        TimeoutSeconds: 120,
        End: true,
      }),
    });
    const { executionArn } = await start({
      stateMachineArn: workflow.stateMachineArn,
    });
    const { taskToken } = await client.getActivityTask({ activityArn });
    expect(taskToken).toEqual(expect.any(String));
    const task = { taskToken: taskToken! };
    const requests = {
      createStateMachine: () =>
        create({ name: name(), roleArn, definition: pass }, restricted),
      describeStateMachine: () => restricted.describeStateMachine(machine),
      updateStateMachine: () =>
        restricted.updateStateMachine({ ...machine, definition: pass }),
      deleteStateMachine: () => restricted.deleteStateMachine(machine),
      listStateMachines: () => restricted.listStateMachines({}),
      tagResource: () =>
        restricted.tagResource({
          resourceArn,
          tags: [{ key: "a", value: "b" }],
        }),
      untagResource: () =>
        restricted.untagResource({ resourceArn, tagKeys: ["a"] }),
      listTagsForResource: () =>
        restricted.listTagsForResource({ resourceArn }),
      validateStateMachineDefinition: () =>
        restricted.validateStateMachineDefinition({ definition: pass }),
      testState: () =>
        restricted.testState({ definition: '{"Type":"Pass","End":true}' }),
      createActivity: () => activity({ name: name() }, restricted),
      describeActivity: () => restricted.describeActivity(registration),
      deleteActivity: () => restricted.deleteActivity(registration),
      listActivities: () => restricted.listActivities({}),
      getActivityTask: () => restricted.getActivityTask(registration),
      publishStateMachineVersion: () =>
        restricted.publishStateMachineVersion(machine),
      listStateMachineVersions: () =>
        restricted.listStateMachineVersions(machine),
      deleteStateMachineVersion: () =>
        restricted.deleteStateMachineVersion({ stateMachineVersionArn }),
      createStateMachineAlias: () =>
        restricted.createStateMachineAlias({ name: "test", ...routes }),
      describeStateMachineAlias: () =>
        restricted.describeStateMachineAlias(alias),
      updateStateMachineAlias: () =>
        restricted.updateStateMachineAlias({ ...alias, ...routes }),
      deleteStateMachineAlias: () => restricted.deleteStateMachineAlias(alias),
      listStateMachineAliases: () =>
        restricted.listStateMachineAliases(machine),
      startExecution: () => restricted.startExecution(machine),
      startSyncExecution: () => restricted.startSyncExecution(machine),
      describeExecution: () => restricted.describeExecution(run),
      describeStateMachineForExecution: () =>
        restricted.describeStateMachineForExecution(run),
      listExecutions: () => restricted.listExecutions(machine),
      getExecutionHistory: () => restricted.getExecutionHistory(run),
      stopExecution: () => restricted.stopExecution(run),
      redriveExecution: () => restricted.redriveExecution(run),
      sendTaskSuccess: () =>
        restricted.sendTaskSuccess({ ...task, output: "{}" }),
      sendTaskFailure: () => restricted.sendTaskFailure(task),
      sendTaskHeartbeat: () => restricted.sendTaskHeartbeat(task),
      describeMapRun: () => restricted.describeMapRun(map),
      listMapRuns: () => restricted.listMapRuns(run),
      updateMapRun: () =>
        restricted.updateMapRun({ ...map, maxConcurrency: 1 }),
    } satisfies Record<keyof StepFunctions, () => Promise<unknown>>;
    for (const [method, invoke] of Object.entries(requests)) {
      const action = "states:" + method[0].toUpperCase() + method.slice(1);
      await denied(invoke(), action);
    }
    await client.sendTaskSuccess({ ...task, output: "{}" });
    await execution(executionArn, "SUCCEEDED");
  },
);

test(
  "Passing roles, adding tags, publishing and revealing secrets require separate permissions",
  { tags: ["cost"] },
  async () => {
    const roleArn = await role();
    const otherRole = await role();
    const n = name();
    const prefix = "arn:aws:states:" + region + ":" + (await account()) + ":";
    const restricted = await caller([
      {
        Effect: "Allow",
        Action: [
          "states:CreateStateMachine",
          "states:UpdateStateMachine",
          "states:CreateActivity",
        ],
        Resource: [prefix + "stateMachine:" + n, prefix + "activity:" + n],
      },
      { Effect: "Allow", Action: "states:TestState", Resource: "*" },
      {
        Effect: "Allow",
        Action: "iam:PassRole",
        Resource: roleArn,
        Condition: {
          StringEquals: { "iam:PassedToService": "states.amazonaws.com" },
        },
      },
    ]);
    const testState = { definition: '{"Type":"Pass","End":true}' };
    const ready = await authorized(() => restricted.testState(testState));
    expect(ready.status).toBe("SUCCEEDED");

    await denied(
      restricted.testState({ ...testState, roleArn: otherRole }),
      "iam:PassRole",
    );
    await denied(
      restricted.testState({
        ...testState,
        revealSecrets: true,
        inspectionLevel: "TRACE",
      }),
      "states:RevealSecrets",
    );
    const tags = [{ key: "fixture", value: "on" }];
    await denied(activity({ name: n, tags }, restricted), "states:TagResource");
    await activity({ name: n }, restricted);
    const input = { name: n, roleArn, definition: pass };
    await denied(
      create({ ...input, roleArn: otherRole }, restricted),
      "iam:PassRole",
    );
    await denied(create({ ...input, tags }, restricted), "states:TagResource");
    await denied(
      create({ ...input, publish: true }, restricted),
      "states:PublishStateMachineVersion",
    );
    const { stateMachineArn } = await create(input, restricted);
    await denied(
      update({ stateMachineArn, roleArn: otherRole }, restricted),
      "iam:PassRole",
    );
    await denied(
      update({ stateMachineArn, definition: fail, publish: true }, restricted),
      "states:PublishStateMachineVersion",
    );
    const original = await client.describeStateMachine({ stateMachineArn });
    expect(original).toMatchObject({ roleArn, definition: pass });
    expect(original).not.toHaveProperty("revisionId");
    const versions = await client.listStateMachineVersions({ stateMachineArn });
    expect(versions.stateMachineVersions).toEqual([]);
    const changed = await update(
      { stateMachineArn, definition: fail },
      restricted,
    );
    expect(changed.revisionId).toEqual(expect.any(String));
  },
);

test("An unrecognized key returns UnrecognizedClientException on DescribeStateMachine", async () => {
  const unknown = new StepFunctions({
    region,
    credentials: {
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    },
  });
  const stateMachineArn = arn({
    region,
    account: await account(),
    name: name(),
  });
  expectError(
    await failure(unknown.describeStateMachine({ stateMachineArn })),
    AwsPermissionError,
    {
      code: "UnrecognizedClientException",
      status: 400,
      message: "The security token included in the request is invalid.",
    },
  );
});
