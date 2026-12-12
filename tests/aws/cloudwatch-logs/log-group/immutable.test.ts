import { afterAll, expect, test } from "vitest";
import { describe as read, destroy, groupName, logs } from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

test("arn, logGroupArn and creationTime stay the same when the calls that set retention, tags, deletion protection, bearer token authentication, the index policy and the transformer change the log group", async () => {
  const logGroupName = groupName("immutable");
  names.push(logGroupName);
  await logs.createLogGroup({ logGroupName });
  const created = (await read(logGroupName))!;
  const { arn, logGroupArn, creationTime } = created;
  const expectSame = async (changed: object = {}) =>
    expect(await read(logGroupName)).toMatchObject({
      arn,
      logGroupArn,
      creationTime,
      ...changed,
    });
  const logGroupIdentifier = logGroupName;

  await logs.putRetentionPolicy({ logGroupName, retentionInDays: 7 });
  await expectSame({ retentionInDays: 7 });
  await logs.deleteRetentionPolicy({ logGroupName });
  await expectSame();

  const resourceArn = logGroupArn!;
  await logs.tagResource({ resourceArn, tags: { a: "1" } });
  await expectSame();
  await logs.untagResource({ resourceArn, tagKeys: ["a"] });
  await expectSame();

  for (const deletionProtectionEnabled of [true, false]) {
    await logs.putLogGroupDeletionProtection({
      logGroupIdentifier,
      deletionProtectionEnabled,
    });
    await expectSame({ deletionProtectionEnabled });
  }

  for (const bearerTokenAuthenticationEnabled of [true, false]) {
    await logs.putBearerTokenAuthentication({
      logGroupIdentifier,
      bearerTokenAuthenticationEnabled,
    });
    await expectSame({ bearerTokenAuthenticationEnabled });
  }

  await logs.putIndexPolicy({
    logGroupIdentifier,
    policyDocument: '{"Fields":["requestId"]}',
  });
  await expectSame();
  await logs.deleteIndexPolicy({ logGroupIdentifier });

  await logs.putTransformer({
    logGroupIdentifier,
    transformerConfig: [{ parseJSON: {} }],
  });
  await expectSame();
  await logs.deleteTransformer({ logGroupIdentifier });
  await expectSame();
});
