import { afterAll, expect, test } from "vitest";
import {
  CreateLogGroupCommand,
  ListTagsForResourceCommand,
  TagResourceCommand,
  UntagResourceCommand,
} from "@aws-sdk/client-cloudwatch-logs";
import {
  caught,
  describe as read,
  destroy,
  groupName,
  logs,
} from "./helpers.ts";

const names: string[] = [];
afterAll(async () => {
  for (const name of names) await destroy(name);
});

// Creates a log group and returns its logGroupArn and arn (the one ending in `:*`).
async function create(label: string, tags?: Record<string, string>) {
  const name = groupName(label);
  names.push(name);
  await logs.send(new CreateLogGroupCommand({ logGroupName: name, tags }));
  const group = (await read(name))!;
  return { name, logGroupArn: group.logGroupArn!, arn: group.arn! };
}

async function tagsOf(resourceArn: string) {
  return (await logs.send(new ListTagsForResourceCommand({ resourceArn })))
    .tags;
}

function numbered(count: number): Record<string, string> {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`tag${i}`, "x"]),
  );
}

const keyConstraint =
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map keys must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]+)$]";
const valueConstraint =
  "1 validation error detected: Value at 'tags' failed to satisfy constraint: Map value must satisfy constraint: [Member must have length less than or equal to 256, Member must have length greater than or equal to 0, Member must satisfy regular expression pattern: ^([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)$]";
const emptyMap = {
  name: "InvalidParameterException",
  message:
    "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length greater than or equal to 1",
  status: 400,
};
const reserved = {
  name: "InvalidParameterException",
  message: "Tags starting with 'AWS:' are reserved for AWS use.",
  status: 400,
};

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
  const invalid = {
    name: "ValidationException",
    message: "Invalid resourceArn",
    status: 400,
  };
  expect(
    await caught(() =>
      logs.send(new ListTagsForResourceCommand({ resourceArn: arn })),
    ),
  ).toEqual(invalid);
  expect(
    await caught(() =>
      logs.send(new TagResourceCommand({ resourceArn: arn, tags: { b: "1" } })),
    ),
  ).toEqual(invalid);
  expect(
    await caught(() =>
      logs.send(
        new UntagResourceCommand({ resourceArn: arn, tagKeys: ["team"] }),
      ),
    ),
  ).toEqual(invalid);
});

test("TagResource adds new keys and overwrites existing ones, keeps keys not in the request, and is listed at once", async () => {
  const { logGroupArn } = await create("tags-tag", { a: "1", b: "2" });
  await logs.send(
    new TagResourceCommand({
      resourceArn: logGroupArn,
      tags: { a: "9", c: "3" },
    }),
  );
  expect(await tagsOf(logGroupArn)).toEqual({ a: "9", b: "2", c: "3" });
});

test("UntagResource removes only the named keys, ignores keys that are not there, and is listed at once", async () => {
  const { logGroupArn } = await create("tags-untag", {
    a: "1",
    b: "2",
    c: "3",
  });
  const response = await logs.send(
    new UntagResourceCommand({
      resourceArn: logGroupArn,
      tagKeys: ["b", "absent"],
    }),
  );
  expect(response.$metadata.httpStatusCode).toBe(200);
  expect(await tagsOf(logGroupArn)).toEqual({ a: "1", c: "3" });
});

test("tagging calls refuse a missing group with ResourceNotFoundException", async () => {
  const { name, logGroupArn } = await create("tags-missing");
  const missingArn = logGroupArn.replace(name, groupName("tags-missing"));
  const missing = {
    name: "ResourceNotFoundException",
    message: "The specified log group does not exist.",
    status: 400,
  };
  expect(
    await caught(() =>
      logs.send(new ListTagsForResourceCommand({ resourceArn: missingArn })),
    ),
  ).toEqual(missing);
  expect(
    await caught(() =>
      logs.send(
        new TagResourceCommand({ resourceArn: missingArn, tags: { a: "1" } }),
      ),
    ),
  ).toEqual(missing);
  expect(
    await caught(() =>
      logs.send(
        new UntagResourceCommand({ resourceArn: missingArn, tagKeys: ["a"] }),
      ),
    ),
  ).toEqual(missing);
});

test("CreateLogGroup refuses 51 tags and creates no group", async () => {
  const name = groupName("tags-51");
  const error = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({ logGroupName: name, tags: numbered(51) }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message:
      "1 validation error detected: Value at 'tags' failed to satisfy constraint: Member must have length less than or equal to 50",
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("TagResource refuses to take a group from 50 to 51 tags and still overwrites a value at 50", async () => {
  const { logGroupArn } = await create("tags-50", numbered(50));
  const error = await caught(() =>
    logs.send(
      new TagResourceCommand({
        resourceArn: logGroupArn,
        tags: { extra: "x" },
      }),
    ),
  );
  expect(error).toEqual({
    name: "InvalidParameterException",
    message: "The resultant tag set must not have more than 50 user tags.",
    status: 400,
  });
  await logs.send(
    new TagResourceCommand({ resourceArn: logGroupArn, tags: { tag0: "y" } }),
  );
  expect(await tagsOf(logGroupArn)).toEqual({ ...numbered(50), tag0: "y" });
});

test("tag keys may have up to 128 characters and values up to 256, and a value may be empty", async () => {
  const { logGroupArn } = await create("tags-lengths");
  const key128 = "k".repeat(128);
  const value256 = "v".repeat(256);
  await logs.send(
    new TagResourceCommand({
      resourceArn: logGroupArn,
      tags: { [key128]: value256, empty: "" },
    }),
  );
  expect(await tagsOf(logGroupArn)).toEqual({ [key128]: value256, empty: "" });

  const longKey = await caught(() =>
    logs.send(
      new TagResourceCommand({
        resourceArn: logGroupArn,
        tags: { ["k".repeat(129)]: "x" },
      }),
    ),
  );
  expect(longKey).toEqual({
    name: "InvalidParameterException",
    message: keyConstraint,
    status: 400,
  });
  const longValue = await caught(() =>
    logs.send(
      new TagResourceCommand({
        resourceArn: logGroupArn,
        tags: { v: "v".repeat(257) },
      }),
    ),
  );
  expect(longValue).toEqual({
    name: "InvalidParameterException",
    message: valueConstraint,
    status: 400,
  });

  const name = groupName("tags-long-key");
  const onCreate = await caught(() =>
    logs.send(
      new CreateLogGroupCommand({
        logGroupName: name,
        tags: { ["k".repeat(129)]: "x" },
      }),
    ),
  );
  expect(onCreate).toEqual({
    name: "InvalidParameterException",
    message: keyConstraint,
    status: 400,
  });
  expect(await read(name)).toBeUndefined();
});

test("tag keys beginning with aws: are refused by CreateLogGroup and TagResource", async () => {
  const name = groupName("tags-aws-prefix");
  expect(
    await caught(() =>
      logs.send(
        new CreateLogGroupCommand({
          logGroupName: name,
          tags: { "aws:team": "a" },
        }),
      ),
    ),
  ).toEqual(reserved);
  expect(await read(name)).toBeUndefined();

  const { logGroupArn } = await create("tags-aws-prefix");
  expect(
    await caught(() =>
      logs.send(
        new TagResourceCommand({
          resourceArn: logGroupArn,
          tags: { "aws:team": "a" },
        }),
      ),
    ),
  ).toEqual(reserved);
});

test("CreateLogGroup and TagResource refuse an empty tags map", async () => {
  const name = groupName("tags-empty");
  expect(
    await caught(() =>
      logs.send(new CreateLogGroupCommand({ logGroupName: name, tags: {} })),
    ),
  ).toEqual(emptyMap);
  expect(await read(name)).toBeUndefined();

  const { logGroupArn } = await create("tags-empty");
  expect(
    await caught(() =>
      logs.send(new TagResourceCommand({ resourceArn: logGroupArn, tags: {} })),
    ),
  ).toEqual(emptyMap);
});
