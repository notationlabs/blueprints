import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  client,
  describe,
  failure,
  missingMember,
  name,
  resources,
  violates,
} from "../kv-helpers.ts";

const { create, store } = resources();
const PATTERN = "[a-zA-Z0-9-_]{1,64}";
const invalid = async (
  call: Promise<unknown>,
  message: string,
  code?: string,
) =>
  expectError(await failure(call), AwsInvalidInputError, {
    code: code ?? "MalformedXML",
    status: 400,
    message,
  });
const longComment = violates(
  "Value '{comment}' at 'comment' failed to satisfy constraint: Member must have length less than or equal to 128",
);

test.concurrent(
  "A name is required, has up to 64 characters and takes only ASCII letters, digits, hyphens and underscores",
  async () => {
    await invalid(
      client.createKeyValueStore({} as never),
      missingMember("name"),
    );
    await invalid(
      create({ Name: "" }),
      `2 validation errors detected: Value '' at 'name' failed to satisfy constraint: Member must have length greater than or equal to 1; Value '' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: ${PATTERN}`,
    );
    const wrong = violates(
      `Value '{name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: ${PATTERN}`,
    );
    // The pattern could be read as a range from 9 to _, which has these.
    for (const character of [":", "@", "[", "\\", "^", " ", ".", "/", "é"])
      await invalid(create({ Name: "bp" + character + "x" }), wrong);
    await invalid(create({ Name: name() + "\n" }), wrong);
    await invalid(
      create({ Name: name().padEnd(65, "x") }),
      `2 validation errors detected: Value '{name}' at 'name' failed to satisfy constraint: Member must have length less than or equal to 64; Value '{name}' at 'name' failed to satisfy constraint: Member must satisfy regular expression pattern: ${PATTERN}`,
    );
    for (const Name of [name().padEnd(64, "x"), "-" + name(), "_" + name()])
      expect((await create({ Name })).KeyValueStore.Name).toBe(Name);
  },
);

test.concurrent(
  "Create and update accept a comment of 128 code points and refuse a longer one or a control character",
  async () => {
    const longest = "😀".repeat(128);
    const made = await store({ Comment: longest });
    const { Name } = made;
    expect((await describe(Name)).KeyValueStore.Comment).toBe(longest);
    const other = "é".repeat(128);
    const { ETag: IfMatch } = await client.updateKeyValueStore({
      Name,
      Comment: other,
      IfMatch: made.ETag,
    });
    expect((await describe(Name)).KeyValueStore.Comment).toBe(other);
    for (const write of [
      (Comment: string) => create({ Comment }),
      (Comment: string) =>
        client.updateKeyValueStore({ Name, Comment, IfMatch }),
    ]) {
      for (const long of ["a".repeat(129), "é".repeat(129)])
        await invalid(write(long), longComment);
      await invalid(write("a\u0001"), "Could not parse XML", "MalformedInput");
    }
    expect((await describe(Name)).KeyValueStore.Comment).toBe(other);
  },
);

test.concurrent(
  "Create and update store whitespace, markup and decomposed characters in a comment unchanged",
  async () => {
    const [first, second] = [" <a>&\"'\r\n\tb ", " e\u0301 "];
    const { Name, ETag: IfMatch } = await store({ Comment: first });
    expect((await describe(Name)).KeyValueStore.Comment).toBe(first);
    await client.updateKeyValueStore({ Name, Comment: second, IfMatch });
    expect((await describe(Name)).KeyValueStore.Comment).toBe(second);
    const empty = await store({ Comment: "" });
    expect((await describe(empty.Name)).KeyValueStore.Comment).toBe("");
  },
);
