import { expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  absentId,
  client,
  describe,
  failure,
  missingMember,
  name,
  resources,
  violates,
  withSuffix,
} from "../kv-helpers.ts";

const { create, store } = resources();
type Tag = { Key: string; Value?: string };
const read = async (Resource: string) =>
  (await client.listTagsForResource({ Resource })).Tags.Items;
const add = (Resource: string, ...Items: Tag[]) =>
  client.tagResource({ Resource, Tags: { Items } });
const remove = (Resource: string, ...Items: string[]) =>
  client.untagResource({ Resource, TagKeys: { Items } });
const many = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ Key: "k" + i, Value: "v" }));

const invalid = async (
  call: Promise<unknown>,
  message: string,
  code = "MalformedXML",
) =>
  expectError(await failure(call), AwsInvalidInputError, {
    code,
    status: 400,
    message,
  });
const PATTERN = "([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)";
const at = (member: string, constraint: string) =>
  violates(
    `Value '{value}' at 'tags.items.{n}.member.${member}' failed to satisfy constraint: Member must ${constraint}`,
  );

const tooLong = (member: "Key" | "Value") =>
  `'{value}' is not a valid value for com.amazon.aws.platform.billing.tagset.type.Tag${member} - it is too long`;

test.concurrent(
  "TagResource merges tags into those set on create, and replaces a value or empties it when the value is omitted",
  async () => {
    const { ARN, Name, ETag } = await store({
      Tags: { Items: [{ Key: "A", Value: "1" }, { Key: "B" }] },
    });
    const initial = [
      { Key: "A", Value: "1" },
      { Key: "B", Value: "" },
    ];
    expect(await read(ARN)).toEqual(initial);
    await add(ARN);
    await client.tagResource({ Resource: ARN, Tags: {} });
    await client.untagResource({ Resource: ARN, TagKeys: {} });
    expect(await read(ARN)).toEqual(initial);
    await add(ARN, { Key: "A", Value: "2" }, { Key: "a", Value: "3" });
    expect(await read(ARN)).toEqual([
      { Key: "A", Value: "2" },
      { Key: "B", Value: "" },
      { Key: "a", Value: "3" },
    ]);
    await add(ARN, { Key: "a", Value: "3" });
    expect(await read(ARN)).toHaveLength(3);
    await add(ARN, { Key: "A" });
    expect(await read(ARN)).toContainEqual({ Key: "A", Value: "" });
    // Tag changes don't count as changes of the store.
    expect((await describe(Name)).ETag).toBe(ETag);
  },
);

test.concurrent(
  "UntagResource removes the named keys, ignores absent ones and lets a key be added again at once",
  async () => {
    const { ARN } = await store({ Tags: { Items: many(3) } });
    await remove(ARN, "k0", "absent", "K1");
    expect(await read(ARN)).toEqual(many(3).slice(1));
    await remove(ARN, "k0");
    await remove(ARN);
    expect(await read(ARN)).toEqual(many(3).slice(1));
    await remove(ARN, "k1");
    await add(ARN, { Key: "k1", Value: "again" });
    expect(await read(ARN)).toContainEqual({ Key: "k1", Value: "again" });
    await remove(ARN, "k1", "k2");
    expect(await read(ARN)).toEqual([]);
  },
);

test.concurrent(
  "Concurrent TagResource calls with different keys all take effect",
  async () => {
    const { ARN } = await store();
    await Promise.all(many(4).map((tag) => add(ARN, tag)));
    expect(await read(ARN)).toEqual(many(4));
  },
);

test.concurrent(
  "Create and TagResource refuse the same invalid tags, and TagResource applies none of a request that has one",
  async () => {
    const { ARN } = await store();
    const refuse = async (message: string, code: string, ...Items: Tag[]) => {
      const Name = name();
      await invalid(create({ Name, Tags: { Items } }), message, code);
      expect(await failure(describe(Name))).toBeInstanceOf(AwsNotFoundError);
      await invalid(add(ARN, { Key: "valid" }, ...Items), message, code);
    };
    const malformed = (message: string, tag: Tag) =>
      refuse(message, "MalformedXML", tag);
    await refuse(
      "Duplicate tag key: '{Key}'.",
      "InvalidTagging",
      { Key: "D", Value: "1" },
      { Key: "D", Value: "2" },
    );
    await refuse(
      "Duplicate tag key: '{Key}'.",
      "InvalidTagging",
      { Key: "D", Value: "1" },
      { Key: "D", Value: "1" },
    );
    await refuse("Tag key cannot start with 'aws:'.", "InvalidTagging", {
      Key: "aws:x",
    });
    await refuse(
      'Invalid System Tag: {Key} must be prefixed with "aws:" in lowercase.',
      "InvalidTagging",
      { Key: "AWS:x" },
    );
    const matching = `satisfy regular expression pattern: ${PATTERN}`;
    // The combining accent and the emoji are neither letters nor numbers.
    for (const Key of ["a!b", "a\nb", "e\u0301", "😀"])
      await malformed(at("key", matching), { Key });
    await malformed(at("value", matching), { Key: "a", Value: "1!" });
    await malformed(at("key", "have length greater than or equal to 1"), {
      Key: "",
    });
    await malformed(at("key", "have length less than or equal to 128"), {
      Key: "k".repeat(129),
    });
    await malformed(at("value", "have length less than or equal to 256"), {
      Key: "k",
      Value: "v".repeat(257),
    });
    // Outside the BMP, the letter has two UTF-16 code units.
    await refuse(tooLong("Key"), "InvalidTagging", { Key: "𠮷".repeat(65) });
    await refuse(tooLong("Value"), "InvalidTagging", {
      Key: "k",
      Value: "𠮷".repeat(129),
    });
    const noKey = { Value: "1" } as never;
    await invalid(
      add(ARN, { Key: "valid" }, noKey),
      violates(
        "Value null at 'tags.items.{n}.member.key' failed to satisfy constraint: Member must not be null",
      ),
    );
    const Name = name();
    expectError(
      await failure(create({ Name, Tags: { Items: [noKey] } })),
      AwsError,
      { code: "InternalFailure", status: 500, message: "UnknownError" },
    );
    expect(await failure(describe(Name))).toBeInstanceOf(AwsNotFoundError);
    expect(await read(ARN)).toEqual([]);
  },
);

test.concurrent(
  "Tags keep spaces and accented letters, with keys of up to 128 and values of up to 256 UTF-16 code units",
  async () => {
    const { ARN } = await store();
    const tags = [
      { Key: " s ", Value: " v " },
      { Key: "é日", Value: "aws:x" },
      { Key: "é".repeat(128), Value: "é".repeat(256) },
      { Key: "𠮷".repeat(64), Value: "𠮷".repeat(128) },
      { Key: "٣", Value: "Ⅷ" },
    ];
    await add(ARN, ...tags);
    const found = await read(ARN);
    expect(found).toHaveLength(tags.length);
    expect(found).toEqual(expect.arrayContaining(tags));
    await remove(ARN, ...tags.map((tag) => tag.Key));
    expect(await read(ARN)).toEqual([]);
  },
);

test.concurrent(
  "A store has at most 50 tags, and a slot is free as soon as a key is removed",
  async () => {
    const tooMany = async (call: Promise<unknown>) =>
      expectError(await failure(call), AwsQuotaExceededError, {
        code: "InvalidTagging",
        status: 400,
        message: "Too many tags.",
      });
    await tooMany(create({ Tags: { Items: many(51) } }));
    const { ARN } = await store();
    await tooMany(add(ARN, ...many(51)));
    expect(await read(ARN)).toEqual([]);
    await add(ARN, ...many(50));
    await add(ARN, { Key: "k1", Value: "replaced" });
    await tooMany(add(ARN, { Key: "extra" }));
    await remove(ARN, "k0");
    await add(ARN, { Key: "extra" });
    expect(await read(ARN)).toHaveLength(50);
  },
);

test.concurrent(
  "The tag calls refuse a request without tags, keys or a resource, and a repeated or empty key to remove",
  async () => {
    const { ARN: Resource } = await store({ Tags: { Items: many(1) } });
    await invalid(
      client.tagResource({ Resource } as never),
      missingMember("tags"),
    );
    await invalid(
      client.untagResource({ Resource } as never),
      missingMember("tagKeys"),
    );
    await invalid(
      remove(Resource, "k0", "k0"),
      "Duplicate tag key: '{Key}'.",
      "InvalidTagging",
    );
    await invalid(
      remove(Resource, ""),
      violates(
        "Value '{keys}' at 'tagKeys.items' failed to satisfy constraint: Member must satisfy constraint: {constraint}",
      ),
    );
    expect(await read(Resource)).toEqual(many(1));
    for (const call of [
      (arn: object) => client.listTagsForResource(arn as never),
      (arn: object) =>
        client.tagResource({ ...arn, Tags: { Items: many(1) } } as never),
      (arn: object) =>
        client.untagResource({ ...arn, TagKeys: { Items: ["a"] } } as never),
    ]) {
      await invalid(call({}), "Resource should not be null", "InvalidArgument");
      await invalid(
        call({ Resource: "bogus" }),
        "ARNs must start with 'arn:'",
        "InvalidArgument",
      );
    }
  },
);

test.concurrent(
  "The tag calls report an absent store, a deleted store and an ARN that ends in the store's name as NoSuchResource",
  async () => {
    const {
      ARN,
      Name,
      ETag: IfMatch,
    } = await store({
      Tags: { Items: many(1) },
    });
    const gone = async (Resource: string) => {
      for (const call of [
        () => read(Resource),
        () => add(Resource, { Key: "a" }),
        () => remove(Resource, "a"),
      ])
        expectError(await failure(call()), AwsNotFoundError, {
          code: "NoSuchResource",
          status: 404,
          message:
            "The specified resource doesn't exist. Update your request and try again.",
        });
    };
    await gone(withSuffix(ARN, absentId));
    await gone(withSuffix(ARN, Name));
    await client.deleteKeyValueStore({ Name, IfMatch });
    await gone(ARN);
  },
);
