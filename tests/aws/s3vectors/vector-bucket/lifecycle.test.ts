import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsPreconditionError,
  vectorBucketArn as buildArn,
} from "../../../../blueprints/aws/s3vectors/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  account,
  between,
  bucketSelector,
  client,
  failure,
  invalid,
  name,
  notFound,
  region,
  required,
  resources,
  settings,
} from "../helpers.ts";

const { bucket, index } = resources();

test("CreateVectorBucket returns the regional ARN and GetVectorBucket reads the same defaults by name and ARN", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  expect(vectorBucketArn).toBe(
    buildArn({ account: await account(), region, vectorBucketName }),
  );
  const { vectorBucket } = await client.getVectorBucket({ vectorBucketName });
  expect(vectorBucket).toEqual({
    vectorBucketName,
    vectorBucketArn,
    creationTime: expect.any(Date),
    encryptionConfiguration: { sseType: "AES256" },
    defaultIndexMode: "ENHANCED",
  });
  expect(
    (await client.getVectorBucket({ vectorBucketArn })).vectorBucket,
  ).toEqual(vectorBucket);
  expect(
    (await client.listTagsForResource({ resourceArn: vectorBucketArn })).tags,
  ).toEqual({});
  expect(
    (await client.getVectorBucketLogging({ vectorBucketName }))
      .vectorBucketLoggingStatus,
  ).toEqual({});
  for (const input of [{}, { vectorBucketName, vectorBucketArn }]) {
    await invalid(client.getVectorBucket(input as never), bucketSelector);
  }
});

test("Creating a bucket twice refuses both identical and changed tags and preserves the original", async () => {
  const input = { vectorBucketName: name(), tags: { owner: "current" } };
  const { vectorBucketArn } = await bucket(input);
  const read = async () =>
    (await client.getVectorBucket({ vectorBucketArn })).vectorBucket;
  const original = await read();
  for (const tags of [input.tags, { owner: "replaced" }]) {
    expectError(
      await failure(bucket({ ...input, tags })),
      AwsAlreadyExistsError,
      {
        code: "ConflictException",
        status: 409,
        message: "A vector bucket with the specified name already exists",
      },
    );
    expect(await read()).toEqual(original);
    expect(
      (await client.listTagsForResource({ resourceArn: vectorBucketArn })).tags,
    ).toEqual(input.tags);
  }
});

test("The bucket default accepts ENHANCED by either selector and refuses CLASSIC in new buckets", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const read = async () =>
    (await client.getVectorBucket({ vectorBucketArn })).vectorBucket;
  const original = await read();
  expect(original.defaultIndexMode).toBe("ENHANCED");
  for (const selector of [{ vectorBucketName }, { vectorBucketArn }]) {
    await client.putVectorBucketDefaultIndexMode({
      ...selector,
      defaultIndexMode: "ENHANCED",
    });
    expect(await read()).toEqual(original);
  }
  for (const selector of [{}, { vectorBucketName, vectorBucketArn }]) {
    await invalid(
      client.putVectorBucketDefaultIndexMode({
        ...selector,
        defaultIndexMode: "ENHANCED",
      } as never),
      bucketSelector,
    );
  }
  await invalid(
    client.putVectorBucketDefaultIndexMode({ vectorBucketName } as never),
    required("defaultIndexMode"),
  );
  await invalid(
    client.putVectorBucketDefaultIndexMode({
      vectorBucketArn,
      defaultIndexMode: "CLASSIC",
    }),
    "defaultIndexMode cannot be set to CLASSIC because this vector bucket does not support CLASSIC mode",
  );
  expect(await read()).toEqual(original);
});

test("Deleting a nonempty bucket fails until its index is deleted, then both selectors report the missing bucket", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket();
  const { indexArn } = await index({ vectorBucketName, ...settings });
  expectError(
    await failure(client.deleteVectorBucket({ vectorBucketArn })),
    AwsPreconditionError,
    {
      code: "ConflictException",
      status: 409,
      message: "The specified vector bucket is not empty",
    },
  );
  expect((await client.getIndex({ indexArn })).index.vectorBucketName).toBe(
    vectorBucketName,
  );
  await client.deleteIndex({ indexArn });
  for (const input of [{}, { vectorBucketName, vectorBucketArn }])
    await invalid(client.deleteVectorBucket(input as never), bucketSelector);
  await client.deleteVectorBucket({ vectorBucketName });
  for (const input of [{ vectorBucketName }, { vectorBucketArn }]) {
    await notFound(client.getVectorBucket(input), "vector bucket");
    await notFound(client.deleteVectorBucket(input), "vector bucket");
    await notFound(
      client.putVectorBucketDefaultIndexMode({
        ...input,
        defaultIndexMode: "ENHANCED",
      }),
      "vector bucket",
    );
    await notFound(client.getVectorBucketLogging(input), "vector bucket");
    await notFound(
      client.putVectorBucketLogging({
        ...input,
        vectorBucketLoggingStatus: {},
      }),
      "vector bucket",
    );
  }
});

test("ListVectorBuckets filters dotted names by prefix and follows the token to a final summary page", async () => {
  const prefix = name() + ".";
  const expected = [];
  for (const suffix of ["first", "last"]) {
    const { vectorBucketName, vectorBucketArn } = await bucket({
      vectorBucketName: prefix + suffix,
    });
    const { creationTime } = (
      await client.getVectorBucket({ vectorBucketName })
    ).vectorBucket;
    expected.push({ vectorBucketName, vectorBucketArn, creationTime });
  }
  await bucket({ vectorBucketName: prefix.slice(0, -1) + "-other" });
  const first = await client.listVectorBuckets({ prefix, maxResults: 1 });
  expect(first.vectorBuckets).toHaveLength(1);
  expect(first.nextToken).toBeTruthy();
  const last = await client.listVectorBuckets({
    prefix,
    maxResults: 1,
    nextToken: first.nextToken,
  });
  expect(last.nextToken).toBeUndefined();
  expect(
    [...first.vectorBuckets, ...last.vectorBuckets].sort((a, b) =>
      a.vectorBucketName.localeCompare(b.vectorBucketName),
    ),
  ).toEqual(expected);
  expect(
    (await client.listVectorBuckets({ prefix: name() })).vectorBuckets,
  ).toEqual([]);
  await invalid(
    client.listVectorBuckets({ prefix, nextToken: "bad" }),
    "Invalid page token",
  );
  for (const maxResults of [0, 501])
    await invalid(
      client.listVectorBuckets({ prefix, maxResults }),
      between("maxResults", 1, 500),
    );
});

test("Deleting an empty tagged bucket frees the name immediately and reusing its ARN starts with no tags", async () => {
  const { vectorBucketName, vectorBucketArn } = await bucket({
    vectorBucketName: name(),
    tags: { former: "yes" },
  });
  const read = async () =>
    (await client.listTagsForResource({ resourceArn: vectorBucketArn })).tags;
  expect(await read()).toEqual({ former: "yes" });
  await client.deleteVectorBucket({ vectorBucketArn });
  expect((await bucket({ vectorBucketName })).vectorBucketArn).toBe(
    vectorBucketArn,
  );
  expect(await read()).toEqual({});
});
