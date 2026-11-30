import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  DeleteRetentionPolicyCommand,
  DescribeLogGroupsCommand,
  PutBearerTokenAuthenticationCommand,
  PutDataProtectionPolicyCommand,
  PutIndexPolicyCommand,
  PutLogGroupDeletionProtectionCommand,
  PutRetentionPolicyCommand,
  type LogGroupClass,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

async function create(
  name: string,
  logGroupClass: LogGroupClass,
): Promise<string> {
  names.push(name);
  await logs.send(
    new CreateLogGroupCommand({ logGroupName: name, logGroupClass }),
  );
  return name;
}

const indexPolicy = JSON.stringify({ Fields: ["requestId"] });
const email = "arn:aws:dataprotection::aws:data-identifier/EmailAddress";
const dataProtectionPolicy = JSON.stringify({
  Name: "policy",
  Version: "2021-06-01",
  Statement: [
    {
      Sid: "audit",
      DataIdentifier: [email],
      Operation: { Audit: { FindingsDestination: {} } },
    },
    {
      Sid: "redact",
      DataIdentifier: [email],
      Operation: { Deidentify: { MaskConfig: {} } },
    },
  ],
});

const standardOnly = {
  name: "ValidationException",
  message: "This operation is only supported on the Standard log class.",
  status: 400,
};
const notForDelivery = {
  name: "ValidationException",
  message: "This operation is not supported for Delivery log class",
  status: 400,
};

test("CreateLogGroup accepts the four classes and DescribeLogGroups returns each class as given", async () => {
  for (const logGroupClass of [
    "STANDARD",
    "INFREQUENT_ACCESS",
    "ESSENTIALS",
    "DELIVERY",
  ] as const) {
    const name = await create(
      groupName(`class-${logGroupClass.toLowerCase()}`),
      logGroupClass,
    );
    expect((await read(name))!.logGroupClass).toBe(logGroupClass);
  }
});

test("CreateLogGroup refuses an unknown class and creates no group", async () => {
  const name = groupName("class-unknown");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({
        logGroupName: name,
        logGroupClass: "FOO" as LogGroupClass,
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message:
      "1 validation error detected: Value at 'logGroupClass' failed to satisfy constraint: Member must satisfy enum value set: [ESSENTIALS, INFREQUENT_ACCESS, DELIVERY, STANDARD]",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

// The class filter lags behind CreateLogGroup by a few seconds, so this waits
// until every group appears under its own class.
test("filtering DescribeLogGroups by INFREQUENT_ACCESS or by ESSENTIALS returns groups of both classes", async () => {
  const prefix = groupName("class-filter");
  const classes = [
    "STANDARD",
    "INFREQUENT_ACCESS",
    "ESSENTIALS",
    "DELIVERY",
  ] as const;
  for (const logGroupClass of classes)
    await create(`${prefix}/${logGroupClass}`, logGroupClass);

  async function filter(logGroupClass: LogGroupClass) {
    const { logGroups } = await logs.send(
      new DescribeLogGroupsCommand({
        logGroupNamePrefix: prefix,
        logGroupClass,
      }),
    );
    return (logGroups ?? [])
      .map((group) => [group.logGroupName, group.logGroupClass])
      .sort();
  }
  for (let attempt = 0; ; attempt++) {
    const counts = await Promise.all(
      classes.map(async (c) => (await filter(c)).length),
    );
    if (counts.join() === "1,2,2,1") break;
    if (attempt === 30)
      throw new Error(`class filter counts stayed at ${counts}`);
    await sleep(2000);
  }

  const both = [
    [`${prefix}/ESSENTIALS`, "ESSENTIALS"],
    [`${prefix}/INFREQUENT_ACCESS`, "INFREQUENT_ACCESS"],
  ];
  expect(await filter("INFREQUENT_ACCESS")).toEqual(both);
  expect(await filter("ESSENTIALS")).toEqual(both);
  expect(await filter("STANDARD")).toEqual([
    [`${prefix}/STANDARD`, "STANDARD"],
  ]);
  expect(await filter("DELIVERY")).toEqual([
    [`${prefix}/DELIVERY`, "DELIVERY"],
  ]);
});

test("a DELIVERY group reports retentionInDays 2 and refuses PutRetentionPolicy and DeleteRetentionPolicy", async () => {
  const name = await create(groupName("class-delivery-retention"), "DELIVERY");
  expect((await read(name))!.retentionInDays).toBe(2);
  for (const days of [1, 7]) {
    const error = await caught(() =>
      logs.send(
        new PutRetentionPolicyCommand({
          logGroupName: name,
          retentionInDays: days,
        }),
      ),
    );
    expect(error).toEqual(notForDelivery);
  }
  const error = await caught(() =>
    logs.send(new DeleteRetentionPolicyCommand({ logGroupName: name })),
  );
  expect(error).toEqual(notForDelivery);
  expect((await read(name))!.retentionInDays).toBe(2);
});

test("INFREQUENT_ACCESS and ESSENTIALS groups refuse PutIndexPolicy and accept data protection, bearer token authentication and deletion protection", async () => {
  const standard = await create(groupName("class-standard-calls"), "STANDARD");
  await logs.send(
    new PutIndexPolicyCommand({
      logGroupIdentifier: standard,
      policyDocument: indexPolicy,
    }),
  );

  for (const logGroupClass of ["INFREQUENT_ACCESS", "ESSENTIALS"] as const) {
    const name = await create(
      groupName(`class-${logGroupClass.toLowerCase()}-calls`),
      logGroupClass,
    );
    const error = await caught(() =>
      logs.send(
        new PutIndexPolicyCommand({
          logGroupIdentifier: name,
          policyDocument: indexPolicy,
        }),
      ),
    );
    expect(error).toEqual(standardOnly);
    await logs.send(
      new PutDataProtectionPolicyCommand({
        logGroupIdentifier: name,
        policyDocument: dataProtectionPolicy,
      }),
    );
    await logs.send(
      new PutBearerTokenAuthenticationCommand({
        logGroupIdentifier: name,
        bearerTokenAuthenticationEnabled: true,
      }),
    );
    await logs.send(
      new PutLogGroupDeletionProtectionCommand({
        logGroupIdentifier: name,
        deletionProtectionEnabled: true,
      }),
    );
    const group = await read(name);
    expect(group!.dataProtectionStatus).toBe("ACTIVATED");
    expect(group!.bearerTokenAuthenticationEnabled).toBe(true);
    expect(group!.deletionProtectionEnabled).toBe(true);
  }
});

test("a DELIVERY group refuses PutIndexPolicy, PutDataProtectionPolicy and PutBearerTokenAuthentication and accepts deletion protection", async () => {
  const name = await create(groupName("class-delivery-calls"), "DELIVERY");
  expect(
    await caught(() =>
      logs.send(
        new PutIndexPolicyCommand({
          logGroupIdentifier: name,
          policyDocument: indexPolicy,
        }),
      ),
    ),
  ).toEqual(standardOnly);
  expect(
    await caught(() =>
      logs.send(
        new PutDataProtectionPolicyCommand({
          logGroupIdentifier: name,
          policyDocument: dataProtectionPolicy,
        }),
      ),
    ),
  ).toEqual(standardOnly);
  expect(
    await caught(() =>
      logs.send(
        new PutBearerTokenAuthenticationCommand({
          logGroupIdentifier: name,
          bearerTokenAuthenticationEnabled: true,
        }),
      ),
    ),
  ).toEqual(notForDelivery);
  await logs.send(
    new PutLogGroupDeletionProtectionCommand({
      logGroupIdentifier: name,
      deletionProtectionEnabled: true,
    }),
  );
  const group = await read(name);
  expect(group!.deletionProtectionEnabled).toBe(true);
  expect(group!.bearerTokenAuthenticationEnabled).toBe(false);
  expect(group).not.toHaveProperty("dataProtectionStatus");
});
