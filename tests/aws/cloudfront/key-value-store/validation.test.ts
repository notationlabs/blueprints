import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import { cloudfront, failure, malformed, stores } from "./helpers.ts";

const store = stores();

test("CreateKeyValueStore without Name, or with a Name that is longer than 64 characters or has a character other than a-z, A-Z, 0-9, - and _, is refused with MalformedXML 400", async () => {
  expectError(
    await failure(cloudfront.createKeyValueStore({} as never)),
    AwsInvalidInputError,
    {
      ...malformed,
      message:
        "1 validation error detected: Value null at 'name' failed to satisfy constraint: Member must not be null",
    },
  );
  const pattern =
    "Member must satisfy regular expression pattern: [a-zA-Z0-9-_]{1,64}";
  for (const [Name, message] of [
    [
      "bad name!",
      `1 validation error detected: Value 'bad name!' at 'name' failed to satisfy constraint: ${pattern}`,
    ],
    [
      "a".repeat(65),
      `2 validation errors detected: Value '${"a".repeat(65)}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64; Value '${"a".repeat(65)}' at 'name' failed to satisfy constraint: ${pattern}`,
    ],
  ]) {
    const error = await failure(cloudfront.createKeyValueStore({ Name }));
    expectError(error, AwsInvalidInputError, malformed);
    expect(error.message).toBe(message);
  }
  // The longest name is accepted, so the 65 characters are refused for their
  // length.
  const longest = name("kvs").padEnd(64, "x");
  expect((await store({ Name: longest })).KeyValueStore.Name).toBe(longest);
});

test("CreateKeyValueStore and UpdateKeyValueStore with a Comment longer than 128 characters are refused with MalformedXML 400, and UpdateKeyValueStore without Comment too", async () => {
  const long = "a".repeat(129);
  const message = `1 validation error detected: Value '${long}' at 'comment' failed to satisfy constraint: Member must have length less than or equal to 128`;
  const refused = await failure(
    cloudfront.createKeyValueStore({ Name: name("kvs"), Comment: long }),
  );
  expectError(refused, AwsInvalidInputError, malformed);
  expect(refused.message).toBe(message);

  const created = await store({ Comment: "a".repeat(128) });
  const { Name } = created.KeyValueStore;
  expect(created.KeyValueStore.Comment).toBe("a".repeat(128));
  const { ETag } = await cloudfront.describeKeyValueStore({ Name });
  const update = await failure(
    cloudfront.updateKeyValueStore({ Name, IfMatch: ETag, Comment: long }),
  );
  expectError(update, AwsInvalidInputError, malformed);
  expect(update.message).toBe(message);
  const without = await failure(
    cloudfront.updateKeyValueStore({ Name, IfMatch: ETag } as never),
  );
  expectError(without, AwsInvalidInputError, malformed);
  expect(without.message).toBe(
    "1 validation error detected: Value null at 'comment' failed to satisfy constraint: Member must not be null",
  );
});

test("CreateKeyValueStore with a tag key that has a character outside the tag pattern is refused with MalformedXML 400", async () => {
  const error = await failure(
    cloudfront.createKeyValueStore({
      Name: name("kvs"),
      Tags: { Items: [{ Key: "bad*key", Value: "v" }] },
    }),
  );
  expectError(error, AwsInvalidInputError, malformed);
  expect(error.message).toBe(
    "1 validation error detected: Value 'bad*key' at 'tags.items.1.member.key' failed to satisfy constraint: Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)",
  );
});
