import { setTimeout as sleep } from "node:timers/promises";
import { CloudWatchLogs } from "@aws-sdk/client-cloudwatch-logs";
import { expect, test } from "vitest";
import {
  AwsPermissionError,
  type CreateStateMachineInput,
} from "../../../../blueprints/aws/sfn/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  client,
  execution,
  failure,
  invalid,
  name,
  region,
  resources,
  until,
} from "../helpers.ts";

const { register, role, machine, update, start } = resources();
const destination = (logGroupArn: string) => ({
  cloudWatchLogsLogGroup: { logGroupArn },
});

test("Logging validates one destination on both setters and retains an unused destination when off", async () => {
  const roleArn = await role();
  const dest = destination(
    "arn:aws:logs:" +
      region +
      ":" +
      (await account()) +
      ":log-group:" +
      name() +
      ":*",
  );
  const loggingConfiguration = { level: "OFF", destinations: [dest] } as const;
  const { stateMachineArn } = await machine(roleArn, {
    loggingConfiguration: { ...loggingConfiguration, destinations: [dest] },
  });
  const id = { stateMachineArn };
  const read = () => client.describeStateMachine(id);
  expect((await read()).loggingConfiguration).toMatchObject({
    ...loggingConfiguration,
    includeExecutionData: false,
  });
  type Logging = NonNullable<CreateStateMachineInput["loggingConfiguration"]>;
  for (const send of [
    (loggingConfiguration: Logging) =>
      machine(roleArn, { loggingConfiguration }),
    (loggingConfiguration: Logging) => update({ ...id, loggingConfiguration }),
  ]) {
    const wrongCount =
      "Invalid Logging Configuration: Must specify exactly one Log Destination.";
    for (const destinations of [undefined, [], [dest, dest]])
      await invalid(
        send({ level: "ALL", destinations }),
        "InvalidLoggingConfiguration",
        wrongCount,
      );
    for (const entry of [{}, { cloudWatchLogsLogGroup: {} }]) {
      await invalid(
        send({ level: "ERROR", destinations: [entry] }),
        "InvalidLoggingConfiguration",
        "Invalid Logging Configuration: Must set valid CloudWatch Log Group ARN.",
      );
    }
  }
  await update({ ...id, loggingConfiguration: { level: "OFF" } });
  expect((await read()).loggingConfiguration).not.toHaveProperty(
    "destinations",
  );
  await update({
    ...id,
    loggingConfiguration: { level: "OFF", destinations: [dest] },
  });
  expect((await read()).loggingConfiguration).toMatchObject(
    loggingConfiguration,
  );
});

async function group() {
  const logs = new CloudWatchLogs({ region });
  const owner = await account();
  const prefix = "arn:aws:logs:" + region + ":" + owner + ":";
  const logGroupName = "/aws/vendedlogs/states/" + name();
  const resourceArn = prefix + "log-group:" + logGroupName;
  await logs.createLogGroup({ logGroupName });
  let removed = false;
  async function removeGroup() {
    if (removed) return;
    await logs.deleteLogGroup({ logGroupName });
    await until(
      () => logs.describeLogGroups({ logGroupNamePrefix: logGroupName }),
      (page) => !page.logGroups?.some((g) => g.logGroupName === logGroupName),
    );
    removed = true;
  }
  register(resourceArn, removeGroup);
  await logs.putResourcePolicy({
    resourceArn,
    policyDocument: JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Sid: "AWSLogDeliveryWrite20150319",
          Effect: "Allow",
          Principal: { Service: ["delivery.logs.amazonaws.com"] },
          Action: ["logs:CreateLogStream", "logs:PutLogEvents"],
          Resource: [resourceArn + ":log-stream:*"],
          Condition: {
            StringEquals: { "aws:SourceAccount": [owner] },
            ArnLike: { "aws:SourceArn": [prefix + "*"] },
          },
        },
      ],
    }),
  });
  async function removePolicy() {
    if (removed) return;
    const policies = await logs.describeResourcePolicies({
      resourceArn,
      policyScope: "RESOURCE",
    });
    const found = policies.resourcePolicies?.[0];
    if (found)
      await logs.deleteResourcePolicy({
        resourceArn,
        expectedRevisionId: found.revisionId,
      });
  }
  register(resourceArn + "/policy", removePolicy);
  async function remove() {
    await removePolicy();
    await removeGroup();
  }
  return { logs, logGroupName, resourceArn, remove };
}

function loggingRole(resourceArn: string) {
  return role([
    {
      Effect: "Allow",
      Action: [
        "logs:CreateLogDelivery",
        "logs:GetLogDelivery",
        "logs:UpdateLogDelivery",
        "logs:DeleteLogDelivery",
        "logs:ListLogDeliveries",
        "logs:DescribeResourcePolicies",
        "logs:DescribeLogGroups",
      ],
      Resource: "*",
    },
    {
      Effect: "Allow",
      Action: ["logs:CreateLogStream", "logs:PutLogEvents"],
      Resource: resourceArn + ":*",
    },
  ]);
}

test(
  "Enabling delivery needs role permissions and a later update can turn delivery off",
  { tags: ["cost"] },
  async () => {
    const { logs, logGroupName, resourceArn } = await group();
    const allowed = await loggingRole(resourceArn);
    const denied = await role();
    const loggingConfiguration = {
      level: "ALL" as const,
      includeExecutionData: true,
      destinations: [destination(resourceArn + ":*")],
    };
    await sleep(10000);
    const { stateMachineArn } = await machine(allowed, {
      loggingConfiguration,
    });
    const id = { stateMachineArn };
    const read = () => client.describeStateMachine(id);
    expect((await read()).loggingConfiguration).toMatchObject(
      loggingConfiguration,
    );
    const marker = name();
    const { executionArn } = await start({
      ...id,
      input: JSON.stringify({ marker }),
    });
    await execution(executionArn, "SUCCEEDED");
    const delivered = (message?: string) =>
      message?.includes(executionArn) && message.includes(marker);
    const deliveries = await until(
      () => logs.filterLogEvents({ logGroupName }),
      (events) => !!events.events?.some((e) => delivered(e.message)),
      120000,
      2500,
    );
    expect(deliveries.events?.some((e) => delivered(e.message))).toBe(true);
    const reduced = {
      level: "FATAL" as const,
      destinations: loggingConfiguration.destinations,
    };
    const changed = await update({ ...id, loggingConfiguration: reduced });
    const previous = await until(
      read,
      (x) => x.revisionId === changed.revisionId,
    );
    expect(previous.loggingConfiguration).toMatchObject({
      ...reduced,
      includeExecutionData: false,
    });
    const cleared = await update({ ...id, loggingConfiguration: {} });
    const after = await until(read, (x) => x.revisionId === cleared.revisionId);
    const disabled = after.loggingConfiguration;
    expect(disabled).toMatchObject({
      level: "OFF",
      includeExecutionData: false,
    });
    expect(disabled).not.toHaveProperty("destinations");
    const permission = { code: "AccessDeniedException", status: 400 };
    expectError(
      await failure(machine(denied, { loggingConfiguration })),
      AwsPermissionError,
      permission,
    );
    expectError(
      await failure(update({ ...id, roleArn: denied, loggingConfiguration })),
      AwsPermissionError,
      permission,
    );
    expect(await read()).toMatchObject({
      roleArn: allowed,
      loggingConfiguration: { level: "OFF" },
    });
  },
);

test(
  "Enabled logging requires the ARN suffix and retains the destination after group deletion",
  { tags: ["cost"] },
  async () => {
    const { resourceArn, remove } = await group();
    const roleArn = await loggingRole(resourceArn);
    const { stateMachineArn } = await machine(roleArn);
    const id = { stateMachineArn };
    const config = (arn: string) => ({
      level: "ALL" as const,
      destinations: [destination(arn)],
    });
    await sleep(10_000);
    const suffixError =
      "Invalid Logging Configuration: Log Group ARN must be provided with '*' qualifier.";
    await invalid(
      machine(roleArn, { loggingConfiguration: config(resourceArn) }),
      "InvalidLoggingConfiguration",
      suffixError,
    );
    await invalid(
      update({ ...id, loggingConfiguration: config(resourceArn) }),
      "InvalidLoggingConfiguration",
      suffixError,
    );
    const loggingConfiguration = config(resourceArn + ":*");
    await update({ ...id, loggingConfiguration });
    await remove();
    const read = () => client.describeStateMachine(id);
    expect((await read()).loggingConfiguration).toMatchObject(
      loggingConfiguration,
    );
    const { executionArn } = await start(id);
    await execution(executionArn, "SUCCEEDED");
    await update({ ...id, loggingConfiguration: { level: "OFF" } });
    expect((await read()).loggingConfiguration).not.toHaveProperty(
      "destinations",
    );
  },
);
