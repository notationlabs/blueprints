import { expect, test } from "vitest";
import {
  AwsAlreadyExistsError,
  AwsInvalidInputError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  type CachePolicyConfig,
  cloudfront,
  config,
  failure,
  policies,
} from "./helpers.ts";

const create = policies();

// A name of `length` characters that no other run uses.
const ofLength = (length: number) => name("cp").padEnd(length, "a");

// Refusals of `overrides` by CreateCachePolicy and by UpdateCachePolicy of
// `target`, a policy that the test created.
async function refusals(
  target: Awaited<ReturnType<typeof create>>,
  overrides: Partial<CachePolicyConfig>,
) {
  const created = await failure(
    cloudfront.createCachePolicy({ CachePolicyConfig: config(overrides) }),
  );
  const updated = await failure(
    cloudfront.updateCachePolicy({
      Id: target.CachePolicy!.Id,
      IfMatch: target.ETag,
      CachePolicyConfig: {
        ...target.CachePolicy!.CachePolicyConfig!,
        ...overrides,
      },
    }),
  );
  return [created, updated];
}

// Whether UpdateCachePolicy of `target` accepts `overrides`, and returns the
// new ETag.
async function accepts(
  target: Awaited<ReturnType<typeof create>>,
  overrides: Partial<CachePolicyConfig>,
) {
  const updated = await cloudfront.updateCachePolicy({
    Id: target.CachePolicy!.Id,
    IfMatch: target.ETag,
    CachePolicyConfig: {
      ...target.CachePolicy!.CachePolicyConfig!,
      ...overrides,
    },
  });
  expect(updated.CachePolicy!.CachePolicyConfig).toMatchObject(overrides);
  return updated;
}

test("CreateCachePolicy and UpdateCachePolicy with a name that starts with managed, in any letter case, are refused with InvalidArgument", async () => {
  const target = await create();
  for (const prefix of ["Managed-", "managed-", "MANAGED-", "mAnAgEd"]) {
    const errors = await refusals(target, { Name: `${prefix}${name("cp")}` });
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message:
          "The parameter Name starts with prefix reserved for managed policies.",
      });
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy with a name that has a space or a dot are refused with InvalidArgument, and A-Z, a-z, 0-9, - and _ are accepted", async () => {
  const target = await create();
  for (const Name of [`${name("cp")} x`, `${name("cp")}.x`]) {
    for (const error of await refusals(target, { Name })) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message:
          "The parameter Name contains characters other than alphanumericals, dashes, and underscores.",
      });
    }
  }
  const Name = `${name("cp")}-AZaz09_`;
  const created = await create({ Name });
  expect(created.CachePolicy!.CachePolicyConfig!.Name).toBe(Name);
  await accepts(target, { Name: `${name("cp")}-AZaz09_` });
});

test("CreateCachePolicy and UpdateCachePolicy accept a name of 128 characters and refuse 129 with InvalidArgument 'The parameter Name is too big.', and an empty name with 'The parameter Name is too small or empty.'", async () => {
  const target = await create();
  for (const error of await refusals(target, { Name: ofLength(129) })) {
    expectError(error, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too big.",
    });
  }
  for (const error of await refusals(target, { Name: "" })) {
    expectError(error, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Name is too small or empty.",
    });
  }
  const created = await create({ Name: ofLength(128) });
  expect(created.CachePolicy!.CachePolicyConfig!.Name).toHaveLength(128);
  await accepts(target, { Name: ofLength(128) });
});

test("CreateCachePolicy and UpdateCachePolicy accept a comment of 128 characters and refuse 129 with InvalidArgument 'The parameter Comment is too big.'", async () => {
  const target = await create();
  for (const error of await refusals(target, { Comment: "c".repeat(129) })) {
    expectError(error, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
      message: "The parameter Comment is too big.",
    });
  }
  const created = await create({ Comment: "c".repeat(128) });
  expect(created.CachePolicy!.CachePolicyConfig!.Comment).toHaveLength(128);
  await accepts(target, { Comment: "d".repeat(128) });
});

const taken = {
  code: "CachePolicyAlreadyExists",
  status: 409,
  message:
    "Another cache policy with the same name already exists within the aws account.",
};

test("CreateCachePolicy with the name of an existing policy is refused with CachePolicyAlreadyExists 409, with the same config or another one", async () => {
  const existing = await create();
  const sent = existing.CachePolicy!.CachePolicyConfig;
  expectError(
    await failure(cloudfront.createCachePolicy({ CachePolicyConfig: sent })),
    AwsAlreadyExistsError,
    taken,
  );
  expectError(
    await failure(
      cloudfront.createCachePolicy({
        CachePolicyConfig: config({ Name: sent.Name, Comment: "other" }),
      }),
    ),
    AwsAlreadyExistsError,
    taken,
  );
  const after = await cloudfront.getCachePolicy({
    Id: existing.CachePolicy!.Id,
  });
  expect(after.CachePolicy).toEqual(existing.CachePolicy);
  expect(after.ETag).toBe(existing.ETag);
});

test("UpdateCachePolicy that renames a policy to the name of another is refused with CachePolicyAlreadyExists 409 and changes nothing", async () => {
  const other = await create();
  const target = await create();
  const { Id, CachePolicyConfig } = target.CachePolicy!;
  expectError(
    await failure(
      cloudfront.updateCachePolicy({
        Id,
        IfMatch: target.ETag,
        CachePolicyConfig: {
          ...CachePolicyConfig!,
          Name: other.CachePolicy!.CachePolicyConfig!.Name,
          Comment: "changed",
        },
      }),
    ),
    AwsAlreadyExistsError,
    taken,
  );
  const read = await cloudfront.getCachePolicy({ Id });
  expect(read.CachePolicy).toEqual(target.CachePolicy);
  expect(read.ETag).toBe(target.ETag);
});

test("names are compared with their letter case: a policy can take the name of another in upper case", async () => {
  const lower = await create();
  const Name = lower.CachePolicy!.CachePolicyConfig!.Name!.toUpperCase();
  const upper = await create({ Name });
  expect(upper.CachePolicy!.CachePolicyConfig!.Name).toBe(Name);
  expect(upper.CachePolicy!.Id).not.toBe(lower.CachePolicy!.Id);
});
