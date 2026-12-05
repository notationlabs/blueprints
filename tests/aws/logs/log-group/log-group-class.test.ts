import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, expect, test } from "vitest";
import { matchError } from "@notation/blueprints-core";
import type { LogGroupClass } from "../../../../blueprints/aws/logs/log-group.ts";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  logs,
  standardOnly,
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
  await logs.createLogGroup({ logGroupName: name, logGroupClass });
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

// The blueprint lists no entry for this message, so the tests check the error
// that the service sent.
async function notForDelivery(error: Error, matched: unknown) {
  expect(matched).toBeUndefined();
  expect(error.name).toBe("ValidationException");
  expect(error.message).toBe(
    "This operation is not supported for Delivery log class",
  );
}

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
  const error = await failure(
    logs.createLogGroup({
      logGroupName: name,
      logGroupClass: "FOO" as LogGroupClass,
    }),
  );
  expect(matchError(error, logs.createLogGroup)).toEqual({
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message:
      "1 validation error detected: Value at 'logGroupClass' failed to satisfy constraint: Member must satisfy enum value set: [ESSENTIALS, INFREQUENT_ACCESS, DELIVERY, STANDARD]",
    callMayHaveApplied: false,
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
    const { logGroups } = await logs.describeLogGroups({
      logGroupNamePrefix: prefix,
      logGroupClass,
    });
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
  for (const days of [1, 7] as const) {
    const error = await failure(
      logs.putRetentionPolicy({ logGroupName: name, retentionInDays: days }),
    );
    await notForDelivery(error, matchError(error, logs.putRetentionPolicy));
  }
  const error = await failure(
    logs.deleteRetentionPolicy({ logGroupName: name }),
  );
  await notForDelivery(error, matchError(error, logs.deleteRetentionPolicy));
  expect((await read(name))!.retentionInDays).toBe(2);
});

test("INFREQUENT_ACCESS and ESSENTIALS groups refuse PutIndexPolicy and accept data protection, bearer token authentication and deletion protection", async () => {
  const standard = await create(groupName("class-standard-calls"), "STANDARD");
  await logs.putIndexPolicy({
    logGroupIdentifier: standard,
    policyDocument: indexPolicy,
  });

  for (const logGroupClass of ["INFREQUENT_ACCESS", "ESSENTIALS"] as const) {
    const name = await create(
      groupName(`class-${logGroupClass.toLowerCase()}-calls`),
      logGroupClass,
    );
    const error = await failure(
      logs.putIndexPolicy({
        logGroupIdentifier: name,
        policyDocument: indexPolicy,
      }),
    );
    expect(matchError(error, logs.putIndexPolicy)).toEqual(standardOnly);
    await logs.putDataProtectionPolicy({
      logGroupIdentifier: name,
      policyDocument: dataProtectionPolicy,
    });
    await logs.putBearerTokenAuthentication({
      logGroupIdentifier: name,
      bearerTokenAuthenticationEnabled: true,
    });
    await logs.putLogGroupDeletionProtection({
      logGroupIdentifier: name,
      deletionProtectionEnabled: true,
    });
    const group = await read(name);
    expect(group!.dataProtectionStatus).toBe("ACTIVATED");
    expect(group!.bearerTokenAuthenticationEnabled).toBe(true);
    expect(group!.deletionProtectionEnabled).toBe(true);
  }
});

test("a DELIVERY group refuses PutIndexPolicy, PutDataProtectionPolicy and PutBearerTokenAuthentication and accepts deletion protection", async () => {
  const name = await create(groupName("class-delivery-calls"), "DELIVERY");
  expect(
    matchError(
      await failure(
        logs.putIndexPolicy({
          logGroupIdentifier: name,
          policyDocument: indexPolicy,
        }),
      ),
      logs.putIndexPolicy,
    ),
  ).toEqual(standardOnly);
  expect(
    matchError(
      await failure(
        logs.putDataProtectionPolicy({
          logGroupIdentifier: name,
          policyDocument: dataProtectionPolicy,
        }),
      ),
      logs.putDataProtectionPolicy,
    ),
  ).toEqual(standardOnly);
  const error = await failure(
    logs.putBearerTokenAuthentication({
      logGroupIdentifier: name,
      bearerTokenAuthenticationEnabled: true,
    }),
  );
  await notForDelivery(
    error,
    matchError(error, logs.putBearerTokenAuthentication),
  );
  await logs.putLogGroupDeletionProtection({
    logGroupIdentifier: name,
    deletionProtectionEnabled: true,
  });
  const group = await read(name);
  expect(group!.deletionProtectionEnabled).toBe(true);
  expect(group!.bearerTokenAuthenticationEnabled).toBe(false);
  expect(group).not.toHaveProperty("dataProtectionStatus");
});
