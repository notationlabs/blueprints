import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
} from "../../../../blueprints/aws/lambda/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  failure,
  functions,
  lambda,
  name,
  region,
  roles,
  withoutMetadata,
} from "../helpers.ts";
import { identity } from "./helpers-resources.ts";

const role = roles();
const createFunction = functions();

// `count` tags, k0 to k<count - 1>.
const numbered = (count: number) =>
  Object.fromEntries(Array.from({ length: count }, (_, i) => [`k${i}`, "v"]));

const tagsOf = async (Resource: string) =>
  (await lambda.listTags({ Resource })).Tags;

const invalid = (message: string) => ({
  kind: "invalid input",
  code: "InvalidParameterValueException",
  status: 400,
  message,
});
// Lambda's own validation, before the call reaches the function, answers
// ValidationException.
const validation = (message: string) => ({
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
  message,
});

const reserved = invalid(
  'One or more of your tags had a problem, please ensure none of your tag names start with "aws:", none are empty, and there are no duplicate tags',
);
const tooMany = invalid("Number of tags exceeds resource tag limit.");
const keyTooLong = validation(
  "1 validation error detected: Value '{tags}' at 'tags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)]",
);
const valueTooLong = validation(
  "1 validation error detected: Value '{tags}' at 'tags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 0, Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*), Member must not be null]",
);

test("tags given to CreateFunction are read by GetFunction's Tags and ListTags, and a function without tags has no Tags in GetFunction and an empty map in ListTags", async () => {
  const Role = await role("tags");
  const Tags = { team: "a", env: "test" };
  const { FunctionName, FunctionArn } = await createFunction("tags", Role, {
    Tags,
  });
  expect(
    (await lambda.getFunction({ FunctionName: FunctionName! })).Tags,
  ).toEqual(Tags);
  expect(
    withoutMetadata(await lambda.listTags({ Resource: FunctionArn! })),
  ).toEqual({
    Tags,
  });

  const untagged = await createFunction("tags-none", Role);
  expect(
    await lambda.getFunction({ FunctionName: untagged.FunctionName! }),
  ).not.toHaveProperty("Tags");
  expect(await tagsOf(untagged.FunctionArn!)).toEqual({});
});

test("TagResource adds keys and replaces values and keeps the keys it isn't given, a key differing only in case is another key, and UntagResource removes the keys it is given and ignores a key that isn't there", async () => {
  const Role = await role("tags-tag");
  const { FunctionArn } = await createFunction("tags-tag", Role, {
    Tags: { keep: "1", change: "2", drop: "3" },
  });
  const Resource = FunctionArn!;
  await lambda.tagResource({
    Resource,
    Tags: { change: "new", add: "4", CHANGE: "upper", empty: "" },
  });
  expect(await tagsOf(Resource)).toEqual({
    keep: "1",
    change: "new",
    CHANGE: "upper",
    drop: "3",
    add: "4",
    empty: "",
  });
  await lambda.untagResource({ Resource, TagKeys: ["drop", "absent"] });
  expect(await tagsOf(Resource)).toEqual({
    keep: "1",
    change: "new",
    CHANGE: "upper",
    add: "4",
    empty: "",
  });
});

test("a key starting with aws:, in any case, is refused by CreateFunction and TagResource with InvalidParameterValueException (400)", async () => {
  const Role = await role("tags-aws");
  expectError(
    await failure(
      createFunction("tags-aws", Role, { Tags: { "aws:team": "a" } }),
    ),
    AwsInvalidInputError,
    reserved,
  );
  const { FunctionArn } = await createFunction("tags-aws", Role);
  for (const key of ["aws:team", "AWS:team"]) {
    expectError(
      await failure(
        lambda.tagResource({ Resource: FunctionArn!, Tags: { [key]: "a" } }),
      ),
      AwsInvalidInputError,
      reserved,
    );
  }
  expect(await tagsOf(FunctionArn!)).toEqual({});
});

test("a key of 128 characters and a value of 256 are accepted, and a key of 129 or a value of 257 is refused by CreateFunction and TagResource with ValidationException (400)", async () => {
  const Role = await role("tags-length");
  const longest = { ["k".repeat(128)]: "v".repeat(256) };
  const { FunctionArn } = await createFunction("tags-length", Role, {
    Tags: longest,
  });
  const Resource = FunctionArn!;
  expect(await tagsOf(Resource)).toEqual(longest);
  for (const [Tags, entry] of [
    [{ ["k".repeat(129)]: "v" }, keyTooLong],
    [{ k: "v".repeat(257) }, valueTooLong],
  ] as const) {
    expectError(
      await failure(createFunction("tags-length", Role, { Tags })),
      AwsInvalidInputError,
      entry,
    );
    expectError(
      await failure(lambda.tagResource({ Resource, Tags })),
      AwsInvalidInputError,
      entry,
    );
  }
  expect(await tagsOf(Resource)).toEqual(longest);
});

test("CreateFunction accepts 50 tags and refuses 51, and TagResource refuses a call that would leave a function with 51 tags, with InvalidParameterValueException (400) 'Number of tags exceeds resource tag limit.'", async () => {
  const Role = await role("tags-count");
  expectError(
    await failure(createFunction("tags-51", Role, { Tags: numbered(51) })),
    AwsInvalidInputError,
    tooMany,
  );
  const { FunctionArn } = await createFunction("tags-50", Role, {
    Tags: numbered(50),
  });
  const Resource = FunctionArn!;
  expect(await tagsOf(Resource)).toEqual(numbered(50));
  expectError(
    await failure(lambda.tagResource({ Resource, Tags: { extra: "x" } })),
    AwsInvalidInputError,
    tooMany,
  );
  // Replacing a value adds no tag, so it is accepted at 50 tags.
  await lambda.tagResource({ Resource, Tags: { k0: "new" } });
  expect(Object.keys((await tagsOf(Resource))!)).toHaveLength(50);
});

test("TagResource with no tags is refused with InvalidParameterValueException (400), and UntagResource with no keys with ValidationException (400)", async () => {
  const Role = await role("tags-empty");
  const { FunctionArn } = await createFunction("tags-empty", Role, {
    Tags: { keep: "1" },
  });
  expectError(
    await failure(lambda.tagResource({ Resource: FunctionArn!, Tags: {} })),
    AwsInvalidInputError,
    invalid("An error occurred and the request cannot be processed."),
  );
  // The SDK sends an empty list of keys as no tagKeys parameter.
  expectError(
    await failure(
      lambda.untagResource({ Resource: FunctionArn!, TagKeys: [] }),
    ),
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value null at 'tagKeys' failed to satisfy constraint: Member must not be null",
    ),
  );
  expect(await tagsOf(FunctionArn!)).toEqual({ keep: "1" });
});

test("TagResource, UntagResource and ListTags refuse the ARN of a function that doesn't exist with ResourceNotFoundException (404) 'Function not found: <arn>'", async () => {
  const { account } = await identity();
  const Resource = `arn:aws:lambda:${region}:${account}:function:${name("missing")}`;
  const entry = {
    kind: "not found",
    code: "ResourceNotFoundException",
    status: 404,
    message: `Function not found: ${Resource}`,
  };
  for (const call of [
    () => lambda.tagResource({ Resource, Tags: { a: "1" } }),
    () => lambda.untagResource({ Resource, TagKeys: ["a"] }),
    () => lambda.listTags({ Resource }),
  ]) {
    expectError(await failure(call()), AwsNotFoundError, entry);
  }
});

test("ListTags refuses a function's name, rather than its ARN, with ValidationException (400)", async () => {
  const Role = await role("tags-name");
  const { FunctionName } = await createFunction("tags-name", Role);
  const error = await failure(lambda.listTags({ Resource: FunctionName! }));
  expectError(
    error,
    AwsInvalidInputError,
    validation(
      "1 validation error detected: Value '{resource}' at 'resource' failed to satisfy constraint: Member must satisfy regular expression pattern: {pattern}",
    ),
  );
  expect(error.message).toContain(`Value '${FunctionName}' at 'resource'`);
});
