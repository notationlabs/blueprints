import { expect, test } from "vitest";
import { stateMachineArn } from "../../../../blueprints/aws/sfn/index.ts";
import {
  account,
  client,
  invalid,
  missing,
  name,
  region,
  required,
  resources,
  route,
  tags,
} from "../helpers.ts";
import { initialTags, verifyTagErrors, verifyTagWrites } from "../tags.ts";

const { machine, role, alias } = resources();

test("Tag writes merge case-sensitive keys, keep the last duplicate and remove only named keys", async () => {
  const { stateMachineArn: resourceArn } = await machine(await role(), {
    tags: initialTags,
  });
  await verifyTagWrites(resourceArn);
  const after = await client.describeStateMachine({
    stateMachineArn: resourceArn,
  });
  expect(after).not.toHaveProperty("tags");
  expect(after).not.toHaveProperty("revisionId");
});

test("Create and tag validate keys, values and the limit of 50 user tags", async () => {
  const roleArn = await role();
  await verifyTagErrors((entries) => machine(roleArn, { tags: entries }));
  const { stateMachineArn: resourceArn } = await machine(roleArn);
  await verifyTagErrors((entries) =>
    client.tagResource({ resourceArn, tags: entries }),
  );
  expect(await tags(resourceArn)).toEqual([]);
  const fifty = Array.from({ length: 50 }, (_, i) => ({
    key: "k" + i,
    value: "v",
  }));
  await client.tagResource({ resourceArn, tags: fifty });
  expect(await tags(resourceArn)).toHaveLength(50);
  await client.tagResource({
    resourceArn,
    tags: [{ key: "k0", value: "updated" }],
  });
  expect(await tags(resourceArn)).toContainEqual({
    key: "k0",
    value: "updated",
  });
  await required(client.tagResource({ resourceArn } as never), "tags");
  await required(client.untagResource({ resourceArn } as never), "tagKeys");
});

test("Versions, aliases and missing machines read as untagged and reject writes", async () => {
  const entries = [{ key: "a", value: "b" }];
  const created = await machine(await role(), { publish: true, tags: entries });
  const version = created.stateMachineVersionArn!;
  const { stateMachineAliasArn } = await alias({
    name: "blue",
    routingConfiguration: [route(version)],
  });
  const absent = stateMachineArn({
    name: name(),
    region,
    account: await account(),
  });
  for (const resourceArn of [absent, version, stateMachineAliasArn]) {
    expect(await tags(resourceArn)).toEqual([]);
    await missing(
      client.tagResource({ resourceArn, tags: entries }),
      "ResourceNotFound",
    );
    await missing(
      client.untagResource({ resourceArn, tagKeys: ["a"] }),
      "ResourceNotFound",
    );
  }
  expect(await tags(created.stateMachineArn)).toEqual(entries);
  for (const call of [
    (resourceArn: string) => client.listTagsForResource({ resourceArn }),
    (resourceArn: string) => client.tagResource({ resourceArn, tags: entries }),
    (resourceArn: string) =>
      client.untagResource({ resourceArn, tagKeys: ["a"] }),
  ]) {
    await invalid(call("invalid"), "InvalidArn");
    await required(call(undefined as never), "resourceArn");
  }
});
