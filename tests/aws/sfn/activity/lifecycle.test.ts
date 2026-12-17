import { expect, test } from "vitest";
import { activityArn as arn } from "../../../../blueprints/aws/sfn/index.ts";
import {
  account,
  activityGone,
  badToken,
  client,
  invalid,
  missing,
  name,
  region,
  required,
  resources,
  tags,
  until,
} from "../helpers.ts";
import { initialTags, verifyTagErrors, verifyTagWrites } from "../tags.ts";

const { activity } = resources();

test("Create assigns an ARN and ignores changed or omitted tags when the name already exists", async () => {
  const input = { name: name(), tags: [{ key: "owner", value: "first" }] };
  const { activityArn, creationDate } = await activity(input);
  const id = { activityArn };
  expect(activityArn).toBe(
    arn({ region, name: input.name, account: await account() }),
  );
  expect(creationDate).toBeInstanceOf(Date);
  for (const replay of [
    input,
    { name: input.name, tags: [{ key: "owner", value: "changed" }] },
    {
      name: input.name,
      encryptionConfiguration: { type: "AWS_OWNED_KEY" } as const,
    },
  ]) {
    expect(await activity(replay)).toMatchObject({ ...id, creationDate });
    expect(await tags(activityArn)).toEqual(input.tags);
  }
  const read = await client.describeActivity(id);
  expect(read).toMatchObject({
    ...id,
    name: input.name,
    creationDate,
    encryptionConfiguration: { type: "AWS_OWNED_KEY" },
  });
  expect(read).not.toHaveProperty("tags");
  expect(read).not.toHaveProperty("encryptionConfiguration.kmsKeyId");
  expect(read).not.toHaveProperty(
    "encryptionConfiguration.kmsDataKeyReusePeriodSeconds",
  );
  await client.deleteActivity(id);
  await activityGone(activityArn);
  await missing(client.describeActivity(id), "ActivityDoesNotExist");
  await missing(client.getActivityTask(id), "ActivityDoesNotExist");
  await client.deleteActivity(id);
  expect(await tags(activityArn)).toEqual([]);
  await missing(
    client.tagResource({ resourceArn: activityArn, tags: input.tags }),
    "ResourceNotFound",
  );
  await missing(
    client.untagResource({ resourceArn: activityArn, tagKeys: ["owner"] }),
    "ResourceNotFound",
  );
  const recreated = await activity({ name: input.name });
  expect(recreated.activityArn).toBe(activityArn);
  expect(recreated.creationDate.getTime()).toBeGreaterThan(
    creationDate.getTime(),
  );
  expect(await tags(activityArn)).toEqual([]);
});

test("Activity tags use the shared calls and preserve the registration and encryption", async () => {
  const input = { name: name(), tags: initialTags };
  const { activityArn, creationDate } = await activity(input);
  await verifyTagWrites(activityArn);
  expect(await client.describeActivity({ activityArn })).toMatchObject({
    activityArn,
    creationDate,
    name: input.name,
    encryptionConfiguration: { type: "AWS_OWNED_KEY" },
  });
});

test("Activity creation validates tags, names and missing fields", async () => {
  await verifyTagErrors((entries) => activity({ name: name(), tags: entries }));
  await required(activity({} as never), "name");
  await invalid(activity({ name: name() + "?" }), "InvalidName");
  for (const invalidName of ["", "a".repeat(81)])
    await invalid(activity({ name: invalidName }), "ValidationException");
  for (const call of [
    (activityArn: string) => client.describeActivity({ activityArn }),
    (activityArn: string) => client.deleteActivity({ activityArn }),
    (activityArn: string) => client.getActivityTask({ activityArn }),
  ]) {
    await required(call(undefined as never), "activityArn");
    await invalid(call("invalid"), "InvalidArn");
  }
});

test("List pages contain only the ARN, name and creation date for each activity", async () => {
  const firstName = name(),
    secondName = name();
  const a = await activity({ name: firstName }),
    b = await activity({ name: secondName });
  const { activities } = await until(
    () => client.listActivities({ maxResults: 0 }),
    (list) =>
      [a, b].every((y) =>
        list.activities.some((x) => x.activityArn === y.activityArn),
      ),
  );
  for (const [created, n] of [
    [a, firstName],
    [b, secondName],
  ] as const) {
    expect(activities).toContainEqual({
      name: n,
      activityArn: created.activityArn,
      creationDate: created.creationDate,
    });
  }
  const page = await client.listActivities({ maxResults: 1 });
  expect(page.activities).toHaveLength(1);
  expect(page.nextToken).toEqual(expect.any(String));
  const next = await client.listActivities({
    maxResults: 1,
    nextToken: page.nextToken,
  });
  expect(next.activities).toHaveLength(1);
  expect(next.activities[0].activityArn).not.toBe(
    page.activities[0].activityArn,
  );
  await badToken(client.listActivities({ nextToken: "invalid" }));
  for (const maxResults of [-1, 1001])
    await invalid(client.listActivities({ maxResults }), "ValidationException");
});
