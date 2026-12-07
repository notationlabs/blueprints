import { afterAll, expect, test } from "vitest";
import {
  describe as read,
  destroy,
  failure,
  groupName,
  httpStatus,
  invalidValidation,
  logs,
  missingGroup,
} from "./helpers.ts";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsQuotaExceededError,
  type CreateLogGroupInput,
  type TagResourceInput,
} from "../../../../blueprints/aws/cloudwatch-logs/index.ts";
import { expectError } from "../../../helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

// Creates a log group and returns its logGroupArn and arn (the one ending in `:*`).
async function create(label: string, tags?: Record<string, string>) {
  const name = groupName(label);
  names.push(name);
  await logs.createLogGroup({ logGroupName: name, tags });
  const group = (await read(name))!;
  return { name, logGroupArn: group.logGroupArn, arn: group.arn };
}

async function tagsOf(resourceArn: string) {
  return (await logs.listTagsForResource({ resourceArn })).tags;
}

function numbered(count: number): Record<string, string> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`tag${i}`, "x"]),
  );
}

// An entry of CreateLogGroup and TagResource that refuses the tags.
function refused(message: string) {
  return {
    kind: "invalid input",
    code: "InvalidParameterException",
    status: 400,
    message,
    callMayHaveApplied: false,
  };
}
const keyConstraint = refused(
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]+)$]",
);
const valueConstraint = refused(
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 0, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)$]",
);
const emptyMap = refused(
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length greater than or equal to 1",
);
const reserved = refused("Tags starting with 'AWS:' are reserved for AWS use.");

const createError = async (input: CreateLogGroupInput) =>
  failure(logs.createLogGroup(input));
const tagError = async (input: TagResourceInput) =>
  failure(logs.tagResource(input));

test("tags given to CreateLogGroup are listed by ListTagsForResource on logGroupArn and are not in DescribeLogGroups", async () => {
  const { name, logGroupArn } = await create("tags-create", {
    team: "a",
    env: "b",
  });
  expect(await tagsOf(logGroupArn)).toEqual({ team: "a", env: "b" });
  const group = await read(name);
  expect(group).not.toHaveProperty("tags");
});

test("ListTagsForResource, TagResource and UntagResource refuse the arn that ends in :*", async () => {
  const { arn } = await create("tags-star-arn", { team: "a" });
  // The entries have no message, so this checks the ones that the service sent.
  const refusedArn = (error: Error) => {
    expectError(error, AwsInvalidInputError, invalidValidation);
    expect(error.message).toBe("Invalid resourceArn");
  };
  const list = await failure(logs.listTagsForResource({ resourceArn: arn }));
  refusedArn(list);
  const tag = await failure(
    logs.tagResource({ resourceArn: arn, tags: { b: "1" } }),
  );
  refusedArn(tag);
  const untag = await failure(
    logs.untagResource({ resourceArn: arn, tagKeys: ["team"] }),
  );
  refusedArn(untag);
});

test("TagResource adds new keys and overwrites existing ones, keeps keys not in the request, and is listed at once", async () => {
  const { logGroupArn } = await create("tags-tag", { a: "1", b: "2" });
  await logs.tagResource({
    resourceArn: logGroupArn,
    tags: { a: "9", c: "3" },
  });
  expect(await tagsOf(logGroupArn)).toEqual({ a: "9", b: "2", c: "3" });
});

test("UntagResource removes only the named keys, ignores keys that are not there, and is listed at once", async () => {
  const { logGroupArn } = await create("tags-untag", {
    a: "1",
    b: "2",
    c: "3",
  });
  const response = await logs.untagResource({
    resourceArn: logGroupArn,
    tagKeys: ["b", "absent"],
  });
  expect(httpStatus(response)).toBe(200);
  expect(await tagsOf(logGroupArn)).toEqual({ a: "1", c: "3" });
});

test("tagging calls refuse a missing group with ResourceNotFoundException", async () => {
  const { name, logGroupArn } = await create("tags-missing");
  const missingArn = logGroupArn.replace(name, groupName("tags-missing"));
  expectError(
    await failure(logs.listTagsForResource({ resourceArn: missingArn })),
    AwsNotFoundError,
    missingGroup,
  );
  expectError(
    await tagError({ resourceArn: missingArn, tags: { a: "1" } }),
    AwsNotFoundError,
    missingGroup,
  );
  expectError(
    await failure(
      logs.untagResource({ resourceArn: missingArn, tagKeys: ["a"] }),
    ),
    AwsNotFoundError,
    missingGroup,
  );
});

test("CreateLogGroup refuses 51 tags and creates no group", async () => {
  const name = groupName("tags-51");
  expectError(
    await createError({ logGroupName: name, tags: numbered(51) }),
    AwsInvalidInputError,
    refused(
      "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
    ),
  );
  expect(await read(name)).toBeUndefined();
});

test("TagResource refuses to take a group from 50 to 51 tags and still overwrites a value at 50", async () => {
  const { logGroupArn } = await create("tags-50", numbered(50));
  expectError(
    await tagError({ resourceArn: logGroupArn, tags: { extra: "x" } }),
    AwsQuotaExceededError,
    {
      kind: "quota",
      code: "InvalidParameterException",
      status: 400,
      message: "The resultant tag set must not have more than 50 user tags.",
    },
  );
  await logs.tagResource({ resourceArn: logGroupArn, tags: { tag0: "y" } });
  expect(await tagsOf(logGroupArn)).toEqual({ ...numbered(50), tag0: "y" });
});

test("tag keys may have up to 128 characters and values up to 256, and a value may be empty", async () => {
  const { logGroupArn } = await create("tags-lengths");
  const key128 = "k".repeat(128);
  const value256 = "v".repeat(256);
  await logs.tagResource({
    resourceArn: logGroupArn,
    tags: { [key128]: value256, empty: "" },
  });
  expect(await tagsOf(logGroupArn)).toEqual({ [key128]: value256, empty: "" });

  expectError(
    await tagError({
      resourceArn: logGroupArn,
      tags: { ["k".repeat(129)]: "x" },
    }),
    AwsInvalidInputError,
    keyConstraint,
  );
  expectError(
    await tagError({ resourceArn: logGroupArn, tags: { v: "v".repeat(257) } }),
    AwsInvalidInputError,
    valueConstraint,
  );

  const name = groupName("tags-long-key");
  expectError(
    await createError({ logGroupName: name, tags: { ["k".repeat(129)]: "x" } }),
    AwsInvalidInputError,
    keyConstraint,
  );
  expect(await read(name)).toBeUndefined();
});

test("tag keys beginning with aws: are refused by CreateLogGroup and TagResource", async () => {
  const name = groupName("tags-aws-prefix");
  expectError(
    await createError({ logGroupName: name, tags: { "aws:team": "a" } }),
    AwsInvalidInputError,
    reserved,
  );
  expect(await read(name)).toBeUndefined();

  const { logGroupArn } = await create("tags-aws-prefix");
  expectError(
    await tagError({ resourceArn: logGroupArn, tags: { "aws:team": "a" } }),
    AwsInvalidInputError,
    reserved,
  );
});

test("CreateLogGroup and TagResource refuse an empty tags map", async () => {
  const name = groupName("tags-empty");
  expectError(
    await createError({ logGroupName: name, tags: {} }),
    AwsInvalidInputError,
    emptyMap,
  );
  expect(await read(name)).toBeUndefined();

  const { logGroupArn } = await create("tags-empty");
  expectError(
    await tagError({ resourceArn: logGroupArn, tags: {} }),
    AwsInvalidInputError,
    emptyMap,
  );
});
