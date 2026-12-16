import { beforeAll, expect, test } from "vitest";
import {
  AwsError,
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPermissionError,
  type CreateDistributionWithTagsOutput,
  type ListTagsForResourceOutput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError, expectLeftOut } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  destroyDistribution,
  distributions,
  failure,
  minimalConfig,
  waitDeployed,
  retryThrottled,
  withoutMetadata,
} from "./helpers.ts";

type Tag = { Key: string; Value?: string };

const create = distributions();

async function createWithTags(Tags: { Items?: Tag[] }) {
  const DistributionConfig = minimalConfig();
  const answer = await retryThrottled(() =>
    cloudfront.createDistributionWithTags({
      DistributionConfigWithTags: { DistributionConfig, Tags },
    }),
  );
  create.track(answer.Distribution.Id);
  return answer;
}

const sortByKey = (tags: Partial<Tag>[] = []) =>
  [...tags].sort((a, b) => (a.Key! < b.Key! ? -1 : a.Key! > b.Key! ? 1 : 0));

async function tagsOf(Resource: string) {
  const answer = await cloudfront.listTagsForResource({ Resource });
  return sortByKey(answer.Tags?.Items);
}

// A distribution created with tags, which most tests tag and untag.
let tagged: CreateDistributionWithTagsOutput;
// ListTagsForResource's answer for `tagged`, right after it was created.
let taggedAtOnce: ListTagsForResourceOutput;
// A distribution created with CreateDistribution, without tags.
let untagged: { Id: string; ARN: string };
// A distribution created with CreateDistributionWithTags and an empty list.
let emptyList: { Id: string; ARN: string };
let account: string;
const initialTags = [
  { Key: name("key"), Value: name("value") },
  { Key: "env", Value: "test" },
];

beforeAll(async () => {
  const [a, b, c] = await Promise.all([
    createWithTags({ Items: initialTags }),
    create(),
    createWithTags({ Items: [] }),
  ]);
  tagged = a;
  taggedAtOnce = await cloudfront.listTagsForResource({
    Resource: a.Distribution!.ARN,
  });
  untagged = b.Distribution!;
  emptyList = c.Distribution!;
  account = a.Distribution!.ARN.split(":")[4];
});

test("ListTagsForResource returns CreateDistributionWithTags's tags right after the call", () => {
  expect(sortByKey(taggedAtOnce.Tags?.Items)).toEqual(sortByKey(initialTags));
  expect(tagged.Distribution!.ARN).toBe(
    `arn:aws:cloudfront::${account}:distribution/${tagged.Distribution!.Id}`,
  );
});

test("CreateDistributionWithTags, GetDistribution, GetDistributionConfig and ListDistributions don't return the distribution's tags", async () => {
  const { Id } = tagged.Distribution!;
  const [{ Key, Value }] = initialTags;
  let listed: unknown;
  let Marker: string | undefined;
  do {
    const page = await cloudfront.listDistributions({ Marker });
    listed = page.DistributionList?.Items?.find((item) => item.Id === Id);
    Marker = page.DistributionList?.NextMarker;
  } while (!listed && Marker);
  expect(listed).toBeDefined();
  expectLeftOut(
    {
      CreateDistributionWithTags: withoutMetadata(tagged),
      GetDistribution: withoutMetadata(
        await cloudfront.getDistribution({ Id }),
      ),
      GetDistributionConfig: withoutMetadata(
        await cloudfront.getDistributionConfig({ Id }),
      ),
      ListDistributions: listed as Record<string, unknown>,
    },
    { Tags: Value, TagKey: Key },
  );
});

test("ListTagsForResource answers an empty Items list for a distribution created without tags or with an empty Tags list", async () => {
  const none = withoutMetadata(
    await cloudfront.listTagsForResource({ Resource: untagged.ARN }),
  );
  const empty = withoutMetadata(
    await cloudfront.listTagsForResource({ Resource: emptyList.ARN }),
  );
  expect(none).toEqual({ Tags: { Items: [] } });
  expect(empty).toEqual({ Tags: { Items: [] } });
});

test("TagResource adds new keys, replaces the values of keys it is given and keeps the keys it isn't given", async () => {
  const Resource = tagged.Distribution!.ARN;
  await cloudfront.tagResource({
    Resource,
    Tags: {
      Items: [
        { Key: "env", Value: "prod" },
        { Key: "added", Value: "yes" },
      ],
    },
  });
  expect(await tagsOf(Resource)).toEqual(
    sortByKey([
      initialTags[0],
      { Key: "env", Value: "prod" },
      { Key: "added", Value: "yes" },
    ]),
  );
});

test("UntagResource removes only the keys it is given, and succeeds for a key that the distribution doesn't have", async () => {
  const Resource = tagged.Distribution!.ARN;
  await cloudfront.tagResource({
    Resource,
    Tags: {
      Items: [
        { Key: "env", Value: "prod" },
        { Key: "added", Value: "yes" },
      ],
    },
  });
  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: ["added", "no-such-key"] },
  });
  expect(await tagsOf(Resource)).toEqual(
    sortByKey([initialTags[0], { Key: "env", Value: "prod" }]),
  );
  // An empty list of keys changes nothing.
  await cloudfront.untagResource({ Resource, TagKeys: { Items: [] } });
  expect(await tagsOf(Resource)).toEqual(
    sortByKey([initialTags[0], { Key: "env", Value: "prod" }]),
  );
});

test("TagResource accepts a 128 character key, a 256 character value, an empty or missing value, the allowed special characters, non-ASCII letters, keys differing only in case and an empty Tags list", async () => {
  const Resource = tagged.Distribution!.ARN;
  const accepted = [
    { Key: "k".repeat(128), Value: "v".repeat(256) },
    { Key: "empty-value", Value: "" },
    { Key: "a Z0_.:/=+-@", Value: "a Z0_.:/=+-@" },
    { Key: "é日本", Value: "ü" },
    { Key: "Case", Value: "upper" },
    { Key: "case", Value: "lower" },
  ];
  await cloudfront.tagResource({ Resource, Tags: { Items: accepted } });
  await cloudfront.tagResource({
    Resource,
    Tags: { Items: [{ Key: "no-value" }] },
  });
  await cloudfront.tagResource({ Resource, Tags: { Items: [] } });
  await cloudfront.tagResource({ Resource, Tags: {} });
  const tags = await tagsOf(Resource);
  for (const tag of accepted) expect(tags).toContainEqual(tag);
  // A tag sent without a value is read back with an empty value.
  expect(tags).toContainEqual({ Key: "no-value", Value: "" });
  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: [...accepted.map((t) => t.Key), "no-value"] },
  });
});

const malformed = (at: string, value: string, constraint: string) =>
  `1 validation error detected: Value '${value}' at '${at}' failed to satisfy constraint: ${constraint}`;
const PATTERN =
  "Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)";

const rejected: Array<{
  label: string;
  Items: Tag[];
  code: string;
  // The message, given the path of the list of tags in the request.
  message: (items: string) => string;
}> = [
  {
    label: "a 129 character key",
    Items: [{ Key: "k".repeat(129), Value: "v" }],
    code: "MalformedXML",
    message: (items) =>
      malformed(
        `${items}.1.member.key`,
        "k".repeat(129),
        "Member must have length less than or equal to 128",
      ),
  },
  {
    label: "a 257 character value",
    Items: [{ Key: "v257", Value: "v".repeat(257) }],
    code: "MalformedXML",
    message: (items) =>
      malformed(
        `${items}.1.member.value`,
        "v".repeat(257),
        "Member must have length less than or equal to 256",
      ),
  },
  {
    label: "an empty key",
    Items: [{ Key: "", Value: "x" }],
    code: "MalformedXML",
    message: (items) =>
      malformed(
        `${items}.1.member.key`,
        "",
        "Member must have length greater than or equal to 1",
      ),
  },
  {
    label: "a key with *",
    Items: [{ Key: "x*", Value: "y" }],
    code: "MalformedXML",
    message: (items) => malformed(`${items}.1.member.key`, "x*", PATTERN),
  },
  {
    label: "a value with *",
    Items: [{ Key: "star", Value: "y*" }],
    code: "MalformedXML",
    message: (items) => malformed(`${items}.1.member.value`, "y*", PATTERN),
  },
  {
    label: "a key with ,",
    Items: [{ Key: "x,", Value: "y" }],
    code: "MalformedXML",
    message: (items) => malformed(`${items}.1.member.key`, "x,", PATTERN),
  },
  {
    label: "a key starting with aws:",
    Items: [{ Key: "aws:foo", Value: "y" }],
    code: "InvalidTagging",
    message: () => "Tag key cannot start with 'aws:'.",
  },
  {
    label: "a key starting with AWS:",
    Items: [{ Key: "AWS:foo", Value: "y" }],
    code: "InvalidTagging",
    message: () =>
      'Invalid System Tag: AWS:foo must be prefixed with "aws:" in lowercase.',
  },
  {
    label: "a key twice",
    Items: [
      { Key: "dup", Value: "1" },
      { Key: "dup", Value: "2" },
    ],
    code: "InvalidTagging",
    message: () => "Duplicate tag key: 'dup'.",
  },
];

function expectRejected(
  error: AwsError,
  rule: (typeof rejected)[number],
  items: string,
) {
  if (rule.code === "MalformedXML") {
    expectError(error, AwsInvalidInputError, {
      code: "MalformedXML",
      status: 400,
    });
  } else {
    expectError(error, AwsInvalidInputError, { code: rule.code, status: 400 });
  }
  expect(error.message).toBe(rule.message(items));
}

test("TagResource refuses keys and values that break the tag rules, and leaves the tags as they were", async () => {
  const Resource = tagged.Distribution!.ARN;
  const before = await tagsOf(Resource);
  for (const rule of rejected) {
    const error = await failure(
      cloudfront.tagResource({ Resource, Tags: { Items: rule.Items } }),
    );
    expectRejected(error, rule, "tags.items");
  }
  expect(await tagsOf(Resource)).toEqual(before);
});

test("CreateDistributionWithTags refuses the same tags with the same errors, naming the member under distributionConfigWithTags", async () => {
  for (const rule of rejected) {
    const error = await failure(createWithTags({ Items: rule.Items }));
    expectRejected(error, rule, "distributionConfigWithTags.tags.items");
  }
});

test("UntagResource refuses an empty key or a 129 character key with MalformedXML", async () => {
  const Resource = tagged.Distribution!.ARN;
  const constraint =
    "Member must satisfy constraint: [Member must have length less than or equal to 128, Member must have length greater than or equal to 1, Member must satisfy regular expression pattern: ([\\p{L}\\p{Z}\\p{N}_.:/=+\\-@]*)]";
  for (const key of ["", "k".repeat(129)]) {
    const error = await failure(
      cloudfront.untagResource({ Resource, TagKeys: { Items: [key] } }),
    );
    expectError(error, AwsInvalidInputError, {
      code: "MalformedXML",
      status: 400,
    });
    expect(error.message).toBe(
      malformed("tagKeys.items", `[${key}]`, constraint),
    );
  }
});

test("a distribution can have 50 tags: TagResource and CreateDistributionWithTags refuse a 51st with InvalidTagging", async () => {
  const Resource = untagged.ARN;
  const fifty = Array.from({ length: 50 }, (_, i) => ({
    Key: `k${i}`,
    Value: `${i}`,
  }));
  const tooMany = "Too many tags.";
  // 51 tags in one call.
  const atOnce = await failure(
    cloudfront.tagResource({
      Resource,
      Tags: { Items: [...fifty, { Key: "k50", Value: "x" }] },
    }),
  );
  expectError(atOnce, AwsInvalidInputError, {
    code: "InvalidTagging",
    status: 400,
  });
  expect(atOnce.message).toBe(tooMany);
  expect(await tagsOf(Resource)).toEqual([]);
  // 50 tags, then one more.
  await cloudfront.tagResource({ Resource, Tags: { Items: fifty } });
  const oneMore = await failure(
    cloudfront.tagResource({
      Resource,
      Tags: { Items: [{ Key: "k50", Value: "x" }] },
    }),
  );
  expectError(oneMore, AwsInvalidInputError, {
    code: "InvalidTagging",
    status: 400,
  });
  expect(oneMore.message).toBe(tooMany);
  // Replacing the value of one of the 50 is allowed.
  await cloudfront.tagResource({
    Resource,
    Tags: { Items: [{ Key: "k0", Value: "new" }] },
  });
  expect((await tagsOf(Resource)).length).toBe(50);
  await cloudfront.untagResource({
    Resource,
    TagKeys: { Items: fifty.map((t) => t.Key) },
  });
  // 51 tags on create.
  const onCreate = await failure(
    createWithTags({ Items: [...fifty, { Key: "k50", Value: "x" }] }),
  );
  expectError(onCreate, AwsInvalidInputError, {
    code: "InvalidTagging",
    status: 400,
  });
  expect(onCreate.message).toBe(tooMany);
});

test("the tagging calls' errors for a Resource that isn't the ARN of one of the account's distributions", async () => {
  const { Id } = tagged.Distribution!;
  const calls = {
    ListTagsForResource: (Resource: string) =>
      cloudfront.listTagsForResource({ Resource }),
    TagResource: (Resource: string) =>
      cloudfront.tagResource({
        Resource,
        Tags: { Items: [{ Key: "x", Value: "y" }] },
      }),
    UntagResource: (Resource: string) =>
      cloudfront.untagResource({ Resource, TagKeys: { Items: ["x"] } }),
  };
  const notFound =
    "The specified resource doesn't exist. Update your request and try again.";
  const otherAccount = `arn:aws:cloudfront::111111111111:distribution/${Id}`;
  for (const [call, send] of Object.entries(calls)) {
    const missing = await failure(
      send(`arn:aws:cloudfront::${account}:distribution/E1111111111111`),
    );
    expectError(missing, AwsNotFoundError, {
      code: "NoSuchResource",
      status: 404,
    });
    expect(missing.message).toBe(notFound);

    for (const Resource of ["not-an-arn", Id]) {
      const error = await failure(send(Resource));
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
      });
      expect(error.message).toBe("ARNs must start with 'arn:'");
    }

    const noId = await failure(
      send(`arn:aws:cloudfront::${account}:distribution/`),
    );
    expectError(noId, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
    });
    expect(noId.message).toBe("Invalid relative Id");

    const wrongType = await failure(
      send(`arn:aws:cloudfront::${account}:foo/${Id}`),
    );
    expectError(wrongType, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
    });
    expect(wrongType.message).toBe("invalid resource type");

    // The ARN with another account ID: ListTagsForResource answers
    // NoSuchResource with the ARN as its message, while TagResource and
    // UntagResource answer InvalidClientTokenId.
    const other = await failure(send(otherAccount));
    if (call === "ListTagsForResource") {
      expectError(other, AwsNotFoundError, {
        code: "NoSuchResource",
        status: 404,
      });
      expect(other.message).toBe(otherAccount);
    } else {
      expectError(other, AwsPermissionError, {
        code: "InvalidClientTokenId",
        status: 403,
      });
      expect(other.message).toBe("No account found for the given parameters");
    }
  }
  // The checks of the tags come before the check of the resource.
  const both = await failure(
    cloudfront.tagResource({
      Resource: `arn:aws:cloudfront::${account}:distribution/E1111111111111`,
      Tags: { Items: [{ Key: "aws:x", Value: "y" }] },
    }),
  );
  expectError(both, AwsInvalidInputError, {
    code: "InvalidTagging",
    status: 400,
  });
  expect(both.message).toBe("Tag key cannot start with 'aws:'.");
});

test(
  "TagResource and UntagResource don't change a deployed distribution's ETag, Status or LastModifiedTime",
  { timeout: 1_800_000 },
  async () => {
    const { Id, ARN: Resource } = tagged.Distribution!;
    const deployed = await waitDeployed(Id);
    const before = {
      ETag: deployed.ETag,
      Status: deployed.Distribution!.Status,
      LastModifiedTime: deployed.Distribution!.LastModifiedTime,
    };
    await cloudfront.tagResource({
      Resource,
      Tags: {
        Items: [
          { Key: "env", Value: "changed" },
          { Key: "new", Value: "1" },
        ],
      },
    });
    await cloudfront.untagResource({ Resource, TagKeys: { Items: ["new"] } });
    const after = await cloudfront.getDistribution({ Id });
    const config = await cloudfront.getDistributionConfig({ Id });
    expect({
      ETag: after.ETag,
      Status: after.Distribution!.Status,
      LastModifiedTime: after.Distribution!.LastModifiedTime,
    }).toEqual(before);
    expect(config.ETag).toBe(before.ETag);
  },
);

test(
  "the tagging calls answer NoSuchResource for the ARN of a deleted distribution",
  { timeout: 1_800_000 },
  async () => {
    await destroyDistribution(untagged.Id);
    const Resource = untagged.ARN;
    const errors = [
      await failure(cloudfront.listTagsForResource({ Resource })),
      await failure(
        cloudfront.tagResource({
          Resource,
          Tags: { Items: [{ Key: "x", Value: "y" }] },
        }),
      ),
      await failure(
        cloudfront.untagResource({ Resource, TagKeys: { Items: ["x"] } }),
      ),
    ];
    for (const error of errors) {
      expectError(error, AwsNotFoundError, {
        code: "NoSuchResource",
        status: 404,
      });
      expect(error.message).toBe(
        "The specified resource doesn't exist. Update your request and try again.",
      );
    }
  },
);
