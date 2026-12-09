import { describe, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/eventbridge/index.ts";
import { expectError } from "../../../helpers.ts";
import { buses, eb, failure, name, withoutMetadata } from "../helpers.ts";
import { invalid, tooManyTags } from "./entries.ts";

const bus = buses();

const sorted = (tags: Array<{ Key?: string; Value?: string }> = []) =>
  [...tags].sort((a, b) => a.Key!.localeCompare(b.Key!));

describe("aws/eventbridge/event-bus tags", () => {
  test("TagResource adds new keys, replaces the values of existing keys and keeps the keys it isn't given; UntagResource removes the keys it's given and ignores keys the bus doesn't have; the next ListTagsForResource returns the tags, and neither changes LastModifiedTime", async () => {
    const { Name, EventBusArn: ResourceARN } = await bus("tags", {
      Tags: [
        { Key: "a", Value: "1" },
        { Key: "b", Value: "2" },
      ],
    });
    const before = await eb.describeEventBus({ Name });
    expect(
      withoutMetadata(
        await eb.tagResource({
          ResourceARN,
          Tags: [
            { Key: "b", Value: "new" },
            { Key: "c", Value: "" },
          ],
        }),
      ),
    ).toEqual({});
    expect(
      sorted((await eb.listTagsForResource({ ResourceARN })).Tags),
    ).toEqual([
      { Key: "a", Value: "1" },
      { Key: "b", Value: "new" },
      { Key: "c", Value: "" },
    ]);
    await eb.untagResource({ ResourceARN, TagKeys: ["a", "missing"] });
    expect(
      sorted((await eb.listTagsForResource({ ResourceARN })).Tags),
    ).toEqual([
      { Key: "b", Value: "new" },
      { Key: "c", Value: "" },
    ]);
    expect((await eb.describeEventBus({ Name })).LastModifiedTime).toEqual(
      before.LastModifiedTime,
    );
  });

  test("CreateEventBus with two tags of the same key keeps the last one", async () => {
    const { EventBusArn: ResourceARN } = await bus("tags-dup", {
      Tags: [
        { Key: "k", Value: "first" },
        { Key: "k", Value: "last" },
      ],
    });
    expect((await eb.listTagsForResource({ ResourceARN })).Tags).toEqual([
      { Key: "k", Value: "last" },
    ]);
  });

  test("a bus has no tags until one is added: ListTagsForResource answers an empty Tags", async () => {
    const { EventBusArn: ResourceARN } = await bus("tags-none");
    expect(
      withoutMetadata(await eb.listTagsForResource({ ResourceARN })),
    ).toEqual({ Tags: [] });
  });

  test("a bus can have 50 tags: CreateEventBus with 51 and TagResource that would make 51 are refused with ValidationException 'The request exceeds the maximum number of tags allowed per resource.'", async () => {
    const fifty = Array.from({ length: 50 }, (_, i) => ({
      Key: `k${i}`,
      Value: "v",
    }));
    const { EventBusArn: ResourceARN } = await bus("tags-50", {
      Tags: fifty,
    });
    const tag = await failure(
      eb.tagResource({ ResourceARN, Tags: [{ Key: "one-more", Value: "v" }] }),
    );
    expectError(tag, AwsQuotaExceededError, tooManyTags);
    expect((await eb.listTagsForResource({ ResourceARN })).Tags).toHaveLength(
      50,
    );
    const Name = name("tags-51");
    bus.track(Name);
    const create = await failure(
      eb.createEventBus({
        Name,
        Tags: [...fifty, { Key: "one-more", Value: "v" }],
      }),
    );
    expectError(create, AwsQuotaExceededError, tooManyTags);
  });

  test("CreateEventBus and TagResource refuse a key that begins with aws: with ValidationException 'Add/Remove system tags is not allowed.'", async () => {
    const { EventBusArn: ResourceARN } = await bus("tags-aws");
    const error = await failure(
      eb.tagResource({ ResourceARN, Tags: [{ Key: "aws:x", Value: "v" }] }),
    );
    const entry = {
      ...invalid,
      message: "Add/Remove system tags is not allowed.",
    };
    expectError(error, AwsInvalidInputError, entry);
    const Name = name("tags-aws-create");
    bus.track(Name);
    expectError(
      await failure(
        eb.createEventBus({ Name, Tags: [{ Key: "aws:x", Value: "v" }] }),
      ),
      AwsInvalidInputError,
      entry,
    );
  });

  test("a tag key of 129 characters is refused by CreateEventBus and TagResource with a ValidationException of the length", async () => {
    const { EventBusArn: ResourceARN } = await bus("tags-long");
    const error = await failure(
      eb.tagResource({
        ResourceARN,
        Tags: [{ Key: "k".repeat(129), Value: "v" }],
      }),
    );
    const entry = {
      ...invalid,
      message:
        "1 validation error detected: Value '{Key}' at 'tags.1.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
    };
    expectError(error, AwsInvalidInputError, entry);
    const Name = name("tags-long-create");
    bus.track(Name);
    expectError(
      await failure(
        eb.createEventBus({
          Name,
          Tags: [{ Key: "k".repeat(129), Value: "v" }],
        }),
      ),
      AwsInvalidInputError,
      entry,
    );
  });
});
