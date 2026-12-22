import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  describe,
  failure,
  keys,
  listed,
  name,
  resources,
  settled,
  withSuffix,
} from "../kv-helpers.ts";

const { create, store } = resources();
// AWS sends no message, for which the SDK gives this one.
const alreadyExists = {
  code: "EntityAlreadyExists",
  status: 409,
  message: "UnknownError",
};
const notFound = {
  code: "EntityNotFound",
  status: 404,
  message: "The specified KeyValueStore does not exist.",
};

test.concurrent(
  "A new store is PROVISIONING, then READY with another ETag and timestamp but the same name, Id and ARN",
  async () => {
    const Name = name();
    const { KeyValueStore: made, ETag, Location } = await create({ Name });
    expect(made).toEqual({
      Name,
      Id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      ARN: expect.stringMatching(
        new RegExp(`^arn:aws:cloudfront::\\d{12}:key-value-store/${made.Id}$`),
      ),
      Status: "PROVISIONING",
      LastModifiedTime: expect.any(Date),
    });
    expect(Location).toBe(
      `https://cloudfront.amazonaws.com/2020-05-31/key-value-store/${made.ARN}`,
    );
    const first = await describe(Name);
    expect(first.KeyValueStore).toMatchObject({ Id: made.Id, ARN: made.ARN });
    const ready = await settled(Name);
    expect(ready.KeyValueStore).toEqual({
      ...made,
      Status: "READY",
      LastModifiedTime: expect.any(Date),
    });
    expect(ready.ETag).not.toBe(ETag);
    expect(ready.KeyValueStore.LastModifiedTime.getTime()).toBeGreaterThan(
      made.LastModifiedTime.getTime(),
    );
  },
);

test.concurrent(
  "Creating a store with a name in use is refused for the same and for changed input, before and after it is READY",
  async () => {
    const input = { Name: name(), Comment: "original" };
    const { KeyValueStore } = await create(input);
    expect(KeyValueStore.Comment).toBe("original");
    const refuse = async () => {
      for (const change of [{}, { Comment: "changed" }])
        expectError(
          await failure(create({ ...input, ...change })),
          AwsAlreadyExistsError,
          alreadyExists,
        );
    };
    await refuse();
    const before = await settled(input.Name);
    await refuse();
    const after = await describe(input.Name);
    expect(after).toMatchObject({
      KeyValueStore: { Id: KeyValueStore.Id, Comment: "original" },
      ETag: before.ETag,
    });
  },
);

test.concurrent(
  "Store names are case-sensitive and calls by name take neither the Id nor the ARN",
  async () => {
    const upper = await store({ Name: name("KVS_Case") });
    const Name = upper.Name.toLowerCase();
    for (const absent of [Name, upper.Id, upper.ARN])
      expectError(await failure(describe(absent)), AwsNotFoundError, notFound);
    const lower = (await create({ Name })).KeyValueStore;
    expect(lower.Id).not.toBe(upper.Id);
    expect((await describe(upper.Name)).KeyValueStore.Id).toBe(upper.Id);
    expect((await describe(Name)).KeyValueStore.Id).toBe(lower.Id);
  },
);

test.concurrent(
  "A store can have the Id of another store as its name, and calls by ARN still reach the store with that Id",
  { tags: ["cost"] },
  async () => {
    const first = await store({ Tags: { Items: [{ Key: "is", Value: "1" }] } });
    const second = await store({
      Name: first.Id,
      Tags: { Items: [{ Key: "is", Value: "2" }] },
    });
    expect((await describe(first.Id)).KeyValueStore.Id).toBe(second.Id);
    const { Tags } = await client.listTagsForResource({ Resource: first.ARN });
    expect(Tags.Items).toEqual([{ Key: "is", Value: "1" }]);
    const { ETag: IfMatch } = await keys.describeKeyValueStore({
      KvsARN: first.ARN,
    });
    await keys.putKey({ KvsARN: first.ARN, Key: "a", Value: "1", IfMatch });
    const count = async (KvsARN: string) =>
      (await keys.describeKeyValueStore({ KvsARN })).ItemCount;
    expect(await count(first.ARN)).toBe(1);
    expect(await count(second.ARN)).toBe(0);
    // The ARN of the IAM guide and of an example in the API guide ends in the
    // name.
    for (const call of [
      () =>
        keys.describeKeyValueStore({
          KvsARN: withSuffix(first.ARN, first.Name),
        }),
      () =>
        client.listTagsForResource({
          Resource: withSuffix(first.ARN, first.Name),
        }),
    ])
      expect((await failure(call())).status).toBe(404);
  },
);

test.concurrent(
  "Deleting a store with pairs and tags frees its name at once for a store with another Id and none of them",
  { tags: ["cost"] },
  async () => {
    const old = await store({ Tags: { Items: [{ Key: "a", Value: "1" }] } });
    const { ETag: contents } = await keys.describeKeyValueStore({
      KvsARN: old.ARN,
    });
    const { ETag: written } = await keys.putKey({
      KvsARN: old.ARN,
      Key: "a",
      Value: "1",
      IfMatch: contents,
    });
    const { Name, ETag: IfMatch } = old;
    await client.deleteKeyValueStore({ Name, IfMatch });
    for (const call of [
      () => describe(Name),
      () => client.deleteKeyValueStore({ Name, IfMatch }),
      () => client.updateKeyValueStore({ Name, Comment: "", IfMatch }),
    ])
      expectError(await failure(call()), AwsNotFoundError, notFound);
    expect((await listed()).map((item) => item.Id)).not.toContain(old.Id);
    const { KeyValueStore } = await create({ Name });
    expect(KeyValueStore.Id).not.toBe(old.Id);
    expect(KeyValueStore.ARN).not.toBe(old.ARN);
    await settled(Name);
    const { Tags } = await client.listTagsForResource({
      Resource: KeyValueStore.ARN,
    });
    expect(Tags.Items).toEqual([]);
    const { Items } = await keys.listKeys({ KvsARN: KeyValueStore.ARN });
    expect(Items).toEqual([]);
    for (const call of [
      () => keys.getKey({ KvsARN: old.ARN, Key: "a" }),
      () =>
        keys.putKey({ KvsARN: old.ARN, Key: "a", Value: "", IfMatch: written }),
    ])
      expect(await failure(call())).toMatchObject({
        code: "ResourceNotFoundException",
        message: "No such Key-Value-Store exists",
      });
  },
);

test.concurrent(
  "Stores with the same number of changes have the same ETag, so the ETag of a deleted store updates and deletes its replacement",
  async () => {
    const [first, second] = await Promise.all([store(), store()]);
    expect(second.ETag).toBe(first.ETag);
    const { Name, ETag: IfMatch } = first;
    await client.deleteKeyValueStore({ Name, IfMatch });
    const replacement = await store({ Name });
    expect(replacement.Id).not.toBe(first.Id);
    await client.deleteKeyValueStore({ Name, IfMatch });
    expectError(await failure(describe(Name)), AwsNotFoundError, notFound);
    await store({ Name });
    const { KeyValueStore } = await client.updateKeyValueStore({
      Name,
      Comment: "replacement",
      IfMatch,
    });
    expect(KeyValueStore.Comment).toBe("replacement");
  },
);

test.concurrent(
  "A store can be updated, tagged and deleted while it is PROVISIONING",
  async () => {
    const { KeyValueStore, ETag } = await create();
    const { Name, ARN: Resource } = KeyValueStore;
    const updated = await client.updateKeyValueStore({
      Name,
      Comment: "early",
      IfMatch: ETag,
    });
    expect(updated.KeyValueStore).toMatchObject({
      Comment: "early",
      Status: "PROVISIONING",
    });
    await client.tagResource({
      Resource,
      Tags: { Items: [{ Key: "a", Value: "1" }] },
    });
    const { Tags } = await client.listTagsForResource({ Resource });
    expect(Tags.Items).toEqual([{ Key: "a", Value: "1" }]);
    await client.deleteKeyValueStore({ Name, IfMatch: updated.ETag });
    expectError(await failure(describe(Name)), AwsNotFoundError, notFound);
  },
);

test.concurrent(
  "Of concurrent creates with the same name, only one makes a store",
  async () => {
    const Name = name();
    const results = await Promise.allSettled(
      ["one", "two", "three"].map((Comment) => create({ Name, Comment })),
    );
    const made = results.filter((r) => r.status === "fulfilled");
    expect(made).toHaveLength(1);
    for (const result of results)
      if (result.status === "rejected")
        expectError(result.reason, AwsAlreadyExistsError, alreadyExists);
    const { Id, Comment } = made[0]!.value.KeyValueStore;
    expect((await settled(Name)).KeyValueStore).toMatchObject({ Id, Comment });
  },
);
