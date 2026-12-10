import { afterAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsQuotaExceededError,
} from "../../../../blueprints/aws/iam/index.ts";
import { failure, iam, trustPolicy } from "../helpers.ts";
import {
  expectAnswer,
  roleExists,
  roleTracker,
  validationError,
} from "./helpers-settings.ts";

const roles = roleTracker();
afterAll(() => roles.destroyRoles());

type Tag = { Key: string; Value: string };

function numbered(count: number, prefix = "k"): Tag[] {
  return Array.from({ length: count }, (_, i) => ({
    Key: `${prefix}${i}`,
    Value: "v",
  }));
}

// The client's output types make a tag's Key and Value optional, as the
// blueprint gives them no call that creates them on their own.
async function tagsOf(name: string): Promise<Tag[]> {
  return (await iam.listRoleTags({ RoleName: name })).Tags as Tag[];
}

// The tags in key order, to compare sets of tags whose order isn't proved.
function sorted(tags: readonly Tag[]): Tag[] {
  return [...tags].sort((a, b) => (a.Key < b.Key ? -1 : 1));
}

const invalidInput = (message: string) => ({
  kind: "invalid input",
  code: "InvalidInputException",
  status: 400,
  message,
});
const duplicate = invalidInput(
  "Duplicate tag keys found. Please note that Tag keys are case insensitive.",
);
const reserved = invalidInput(
  "Tag keys beginning with aws: are reserved for system use.",
);
const tooMany = validationError(
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
);
const keyTooLong = validationError(
  "1 validation error detected: Value at 'tags.1.member.key' failed to satisfy constraint: Member must have length less than or equal to 128",
);
const valueTooLong = validationError(
  "1 validation error detected: Value at 'tags.1.member.value' failed to satisfy constraint: Member must have length less than or equal to 256",
);

async function createError(label: string, Tags: Tag[]) {
  const name = roles.name(label);
  const error = await failure(
    iam.createRole({
      RoleName: name,
      AssumeRolePolicyDocument: trustPolicy(),
      Tags,
    }),
  );
  return { name, error };
}

test("tags given to CreateRole are returned by GetRole and ListRoleTags in the order that CreateRole was given them", async () => {
  const tags = [
    { Key: "zeta", Value: "1" },
    { Key: "Alpha", Value: "2" },
    { Key: "mid", Value: "3" },
    { Key: "beta", Value: "4" },
    { Key: "Omega", Value: "5" },
    { Key: "delta", Value: "6" },
  ];
  const name = await roles.create("tags-create", { Tags: tags });
  expect((await iam.getRole({ RoleName: name })).Role.Tags).toEqual(tags);
  const listed = await iam.listRoleTags({ RoleName: name });
  expect(listed.Tags).toEqual(tags);
  expect(listed.IsTruncated).toBe(false);
  expect(listed).not.toHaveProperty("Marker");
});

test("a role without tags has no Tags in GetRole, and ListRoleTags returns an empty list", async () => {
  const name = await roles.create("tags-none");
  expect((await iam.getRole({ RoleName: name })).Role).not.toHaveProperty(
    "Tags",
  );
  const listed = await iam.listRoleTags({ RoleName: name });
  expect(listed.Tags).toEqual([]);
  expect(listed.IsTruncated).toBe(false);
});

test("TagRole adds new keys and replaces the values of existing keys, and keeps the keys it isn't given, and the next GetRole and ListRoleTags return the tags", async () => {
  const name = await roles.create("tags-tag", {
    Tags: [
      { Key: "keep", Value: "1" },
      { Key: "change", Value: "2" },
    ],
  });
  await iam.tagRole({
    RoleName: name,
    Tags: [
      { Key: "change", Value: "new" },
      { Key: "add", Value: "3" },
    ],
  });
  const expected = [
    { Key: "add", Value: "3" },
    { Key: "change", Value: "new" },
    { Key: "keep", Value: "1" },
  ];
  expect(
    sorted((await iam.getRole({ RoleName: name })).Role.Tags as Tag[]),
  ).toEqual(expected);
  expect(sorted(await tagsOf(name))).toEqual(expected);
});

test("TagRole with a key that differs only in case from an existing key replaces that tag, key and value, rather than adding one", async () => {
  const name = await roles.create("tags-case", {
    Tags: [{ Key: "team", Value: "a" }],
  });
  await iam.tagRole({ RoleName: name, Tags: [{ Key: "TEAM", Value: "b" }] });
  expect(await tagsOf(name)).toEqual([{ Key: "TEAM", Value: "b" }]);
});

test("UntagRole removes the keys it is given, matching them without regard to case, and ignores a key that isn't on the role", async () => {
  const name = await roles.create("tags-untag", {
    Tags: [
      { Key: "one", Value: "1" },
      { Key: "Two", Value: "2" },
      { Key: "three", Value: "3" },
    ],
  });
  await iam.untagRole({ RoleName: name, TagKeys: ["one", "TWO", "absent"] });
  expect(await tagsOf(name)).toEqual([{ Key: "three", Value: "3" }]);
  await iam.untagRole({ RoleName: name, TagKeys: ["absent"] });
  expect(await tagsOf(name)).toEqual([{ Key: "three", Value: "3" }]);
});

test("CreateRole refuses two tags with the same key, in the same or a different case, with InvalidInputException (400), and creates no role", async () => {
  for (const second of ["team", "TEAM"]) {
    const { name, error } = await createError("tags-dup", [
      { Key: "team", Value: "a" },
      { Key: second, Value: "b" },
    ]);
    expectAnswer(error, AwsInvalidInputError, duplicate);
    expect(await roleExists(name)).toBe(false);
  }
});

test("TagRole refuses two tags with the same key, in the same or a different case, with InvalidInputException (400), and changes no tag", async () => {
  const name = await roles.create("tags-dup-tag", {
    Tags: [{ Key: "keep", Value: "1" }],
  });
  for (const second of ["team", "TEAM"]) {
    expectAnswer(
      await failure(
        iam.tagRole({
          RoleName: name,
          Tags: [
            { Key: "team", Value: "a" },
            { Key: second, Value: "b" },
          ],
        }),
      ),
      AwsInvalidInputError,
      duplicate,
    );
  }
  expect(await tagsOf(name)).toEqual([{ Key: "keep", Value: "1" }]);
});

test("CreateRole accepts 50 tags", async () => {
  const name = await roles.create("tags-50", { Tags: numbered(50) });
  expect(sorted(await tagsOf(name))).toEqual(sorted(numbered(50)));
});

test("CreateRole refuses 51 tags with ValidationError (400), and creates no role", async () => {
  const { name, error } = await createError("tags-51", numbered(51));
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, tooMany);
});

test("TagRole that would take a role from 50 to 51 tags is refused with LimitExceededException (409), and adds no tag", async () => {
  const name = await roles.create("tags-50-tag", { Tags: numbered(50) });
  const error = await failure(
    iam.tagRole({ RoleName: name, Tags: [{ Key: "extra", Value: "x" }] }),
  );
  expectAnswer(error, AwsQuotaExceededError, {
    kind: "quota",
    code: "LimitExceededException",
    status: 409,
    message: "The number of tags has reached the maximum limit.",
  });
  expect(await tagsOf(name)).toHaveLength(50);
  // Replacing the value of a tag the role has adds none, so it is accepted
  // at 50 tags.
  await iam.tagRole({ RoleName: name, Tags: [{ Key: "k0", Value: "new" }] });
  expect((await tagsOf(name)).find((tag) => tag.Key === "k0")?.Value).toBe(
    "new",
  );
});

test("TagRole refuses 51 tags in one request with ValidationError (400)", async () => {
  const name = await roles.create("tags-51-tag");
  const error = await failure(
    iam.tagRole({ RoleName: name, Tags: numbered(51) }),
  );
  expect(await tagsOf(name)).toEqual([]);
  expectAnswer(error, AwsInvalidInputError, tooMany);
});

test("TagRole with an empty tag list is refused with InvalidInputException (400) 'Error occurred while validating input. '", async () => {
  const name = await roles.create("tags-empty-list");
  expectAnswer(
    await failure(iam.tagRole({ RoleName: name, Tags: [] })),
    AwsInvalidInputError,
    invalidInput("Error occurred while validating input. "),
  );
});

test("a key of 128 characters, a value of 256 characters and an empty value are accepted by CreateRole and TagRole", async () => {
  const tags = [
    { Key: "k".repeat(128), Value: "v".repeat(256) },
    { Key: "empty", Value: "" },
  ];
  const name = await roles.create("tags-lengths", { Tags: tags });
  expect(await tagsOf(name)).toEqual(tags);
  const other = await roles.create("tags-lengths-tag");
  await iam.tagRole({ RoleName: other, Tags: tags });
  expect(sorted(await tagsOf(other))).toEqual(sorted(tags));
});

test("CreateRole refuses a key of 129 characters with ValidationError (400), and creates no role", async () => {
  const { name, error } = await createError("tags-key-129", [
    { Key: "k".repeat(129), Value: "v" },
  ]);
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, keyTooLong);
});

test("TagRole refuses a key of 129 characters with ValidationError (400)", async () => {
  const name = await roles.create("tags-key-129-tag");
  expectAnswer(
    await failure(
      iam.tagRole({
        RoleName: name,
        Tags: [{ Key: "k".repeat(129), Value: "v" }],
      }),
    ),
    AwsInvalidInputError,
    keyTooLong,
  );
});

test("UntagRole refuses a key of 129 characters with ValidationError (400), and removes no tag", async () => {
  const name = await roles.create("tags-untag-129", {
    Tags: [{ Key: "keep", Value: "1" }],
  });
  expectAnswer(
    await failure(
      iam.untagRole({ RoleName: name, TagKeys: ["keep", "k".repeat(129)] }),
    ),
    AwsInvalidInputError,
    validationError(
      "1 validation error detected: Value at 'tagKeys' failed to satisfy constraint: Member must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: [\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]+, Member must not be null]",
    ),
  );
  expect(await tagsOf(name)).toEqual([{ Key: "keep", Value: "1" }]);
});

test("CreateRole refuses a value of 257 characters with ValidationError (400), and creates no role", async () => {
  const { name, error } = await createError("tags-value-257", [
    { Key: "k", Value: "v".repeat(257) },
  ]);
  expect(await roleExists(name)).toBe(false);
  expectAnswer(error, AwsInvalidInputError, valueTooLong);
});

test("TagRole refuses a value of 257 characters with ValidationError (400)", async () => {
  const name = await roles.create("tags-value-257-tag");
  expectAnswer(
    await failure(
      iam.tagRole({
        RoleName: name,
        Tags: [{ Key: "k", Value: "v".repeat(257) }],
      }),
    ),
    AwsInvalidInputError,
    valueTooLong,
  );
});

test("a key beginning with aws:, in any case, is refused with InvalidInputException (400) by CreateRole, which creates no role, and by TagRole", async () => {
  for (const Key of ["aws:team", "AWS:team", "Aws:team"]) {
    const { name, error } = await createError("tags-aws", [
      { Key, Value: "a" },
    ]);
    expectAnswer(error, AwsInvalidInputError, reserved);
    expect(await roleExists(name)).toBe(false);
  }
  const other = await roles.create("tags-aws-tag");
  for (const Key of ["aws:team", "AWS:team", "Aws:team"]) {
    expectAnswer(
      await failure(
        iam.tagRole({ RoleName: other, Tags: [{ Key, Value: "a" }] }),
      ),
      AwsInvalidInputError,
      reserved,
    );
  }
  expect(await tagsOf(other)).toEqual([]);
});

test("ListRoleTags with MaxItems 1 returns one tag per page, with IsTruncated and a Marker until the last page", async () => {
  const tags = numbered(3, "page");
  const name = await roles.create("tags-pages", { Tags: tags });
  const pages = [];
  let Marker: string | undefined;
  do {
    const page = await iam.listRoleTags({
      RoleName: name,
      MaxItems: 1,
      Marker,
    });
    pages.push(page);
    Marker = page.Marker;
    expect(page.IsTruncated).toBe(Marker !== undefined);
  } while (Marker);
  expect(pages.map((page) => page.Tags)).toEqual(tags.map((tag) => [tag]));
  expect(pages.at(-1)).not.toHaveProperty("Marker");
});
