import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  describe,
  failure,
  listed,
  missingMember,
  resources,
} from "../kv-helpers.ts";

const { store } = resources();
const invalidVersion = {
  code: "InvalidIfMatchVersion",
  status: 400,
  message: "The If-Match version is missing or not valid for the resource.",
};
const staleVersion = {
  code: "PreconditionFailed",
  status: 412,
  message:
    "The request failed because it didn't meet the preconditions in one or more request-header fields.",
};

test.concurrent(
  "UpdateKeyValueStore replaces a comment or empties it, and ListKeyValueStores never returns it",
  async () => {
    const { Name, Id, ARN, ...made } = await store({
      Tags: { Items: [{ Key: "a", Value: "1" }] },
    });
    expect((await describe(Name)).KeyValueStore).not.toHaveProperty("Comment");
    let IfMatch = made.ETag;
    for (const Comment of ["first", "second", ""]) {
      const answer = await client.updateKeyValueStore({
        Name,
        Comment,
        IfMatch,
      });
      expect(answer.KeyValueStore).toMatchObject({ Name, Id, ARN, Comment });
      expect(answer.ETag).not.toBe(IfMatch);
      IfMatch = answer.ETag;
      const read = await describe(Name);
      expect(read.KeyValueStore).toMatchObject({ Name, Id, ARN, Comment });
      expect(read.ETag).toBe(IfMatch);
      const entry = (await listed()).find((item) => item.Id === Id);
      expect(entry).toMatchObject({ Name, Id, ARN, Status: "READY" });
      expect(entry).not.toHaveProperty("Comment");
    }
    const { Tags } = await client.listTagsForResource({ Resource: ARN });
    expect(Tags.Items).toEqual([{ Key: "a", Value: "1" }]);
  },
);

test.concurrent(
  "UpdateKeyValueStore moves LastModifiedTime, and returns it some milliseconds earlier than DescribeKeyValueStore does",
  async () => {
    const { Name, ETag: IfMatch } = await store();
    const before = (await describe(Name)).KeyValueStore.LastModifiedTime;
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const { KeyValueStore } = await client.updateKeyValueStore({
      Name,
      Comment: "a",
      IfMatch,
    });
    const answered = KeyValueStore.LastModifiedTime.getTime();
    const read = (
      await describe(Name)
    ).KeyValueStore.LastModifiedTime.getTime();
    expect(answered - before.getTime()).toBeGreaterThanOrEqual(1500);
    expect(read - answered).toBeGreaterThan(0);
    expect(read - answered).toBeLessThan(1000);
  },
);

test.concurrent(
  "UpdateKeyValueStore refuses a request without a comment and keeps the stored comment",
  async () => {
    const { Name, ETag: IfMatch } = await store({ Comment: "kept" });
    expectError(
      await failure(client.updateKeyValueStore({ Name, IfMatch } as never)),
      AwsInvalidInputError,
      {
        code: "MalformedXML",
        status: 400,
        message: missingMember("comment"),
      },
    );
    const read = await describe(Name);
    expect(read.KeyValueStore.Comment).toBe("kept");
    expect(read.ETag).toBe(IfMatch);
  },
);

test.concurrent(
  "Writing the same comment again changes the ETag, and restoring an earlier comment doesn't restore its ETag",
  async () => {
    const { Name, ETag } = await store({ Comment: "a" });
    const update = async (Comment: string, IfMatch: string) =>
      (await client.updateKeyValueStore({ Name, Comment, IfMatch })).ETag;
    const same = await update("a", ETag);
    const changed = await update("b", same);
    const restored = await update("a", changed);
    expect(new Set([ETag, same, changed, restored]).size).toBe(4);
    for (const IfMatch of [ETag, same])
      expectError(
        await failure(update("c", IfMatch)),
        AwsPreconditionError,
        staleVersion,
      );
  },
);

test.concurrent(
  "Update and delete refuse a missing, malformed or stale ETag and change nothing",
  async () => {
    const { Name, ETag, ...made } = await store({ Comment: "original" });
    const { ETag: current } = await client.updateKeyValueStore({
      Name,
      Comment: "current",
      IfMatch: ETag,
    });
    const calls = [
      (IfMatch?: string) =>
        client.updateKeyValueStore({ Name, Comment: "lost", IfMatch } as never),
      (IfMatch?: string) =>
        client.deleteKeyValueStore({ Name, IfMatch } as never),
    ];
    for (const call of calls) {
      expectError(await failure(call()), AwsInvalidInputError, {
        code: "MalformedXML",
        status: 400,
        message: missingMember("ifMatch"),
      });
      // The contents of a store have an ETag of their own, which starts with KV.
      for (const invalid of [
        "",
        " ",
        "bogus",
        `"${current}"`,
        "*",
        "KV" + current,
      ])
        expectError(
          await failure(call(invalid)),
          AwsInvalidInputError,
          invalidVersion,
        );
      expectError(
        await failure(call(ETag)),
        AwsPreconditionError,
        staleVersion,
      );
    }
    const read = await describe(Name);
    expect(read.ETag).toBe(current);
    expect(read.KeyValueStore).toMatchObject({
      Id: made.Id,
      Comment: "current",
    });
  },
);

test.concurrent(
  "Of concurrent updates with the same ETag, only one is applied",
  async () => {
    const { Name, ETag: IfMatch } = await store();
    const results = await Promise.allSettled(
      ["one", "two", "three"].map((Comment) =>
        client.updateKeyValueStore({ Name, Comment, IfMatch }),
      ),
    );
    const applied = results.filter((r) => r.status === "fulfilled");
    expect(applied).toHaveLength(1);
    for (const result of results)
      if (result.status === "rejected")
        expectError(result.reason, AwsPreconditionError, staleVersion);
    expect(await describe(Name)).toMatchObject({
      ETag: applied[0]!.value.ETag,
      KeyValueStore: {
        Comment: applied[0]!.value.KeyValueStore.Comment,
      },
    });
  },
);
