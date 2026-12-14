import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  type CachePolicyConfig,
  cloudfront,
  config,
  destroy,
  failure,
  NOTHING,
  policies,
} from "./helpers.ts";

const create = policies();

// The errors of CreateCachePolicy with `overrides`, and of UpdateCachePolicy
// with them on a policy that the test created.
async function refusals(overrides: Partial<CachePolicyConfig>) {
  const { CachePolicy, ETag } = await create();
  const errors = [
    await failure(
      cloudfront.createCachePolicy({ CachePolicyConfig: config(overrides) }),
    ),
    await failure(
      cloudfront.updateCachePolicy({
        Id: CachePolicy!.Id,
        IfMatch: ETag,
        CachePolicyConfig: {
          ...CachePolicy!.CachePolicyConfig!,
          ...overrides,
        },
      }),
    ),
  ];
  // The account has room for only 20 custom policies, which the lanes share.
  await destroy(CachePolicy!.Id);
  return errors;
}

const disabled = { MinTTL: 0, DefaultTTL: 0, MaxTTL: 0 };

test("CreateCachePolicy and UpdateCachePolicy refuse TTLs out of the order MinTTL <= DefaultTTL <= MaxTTL with InvalidArgument", async () => {
  for (const ttls of [
    { MinTTL: 500, DefaultTTL: 100, MaxTTL: 1000 },
    { MinTTL: 1, DefaultTTL: 2000, MaxTTL: 1000 },
  ]) {
    for (const error of await refusals(ttls)) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message:
          "MinTTL, MaxTTL and DefaultTTL should follow order MinTTL less than or equal to DefaultTTL less than or equal to MaxTTL",
      });
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy refuse a negative TTL or one above 3153600000 with InvalidArgument 'The parameter {name} is not within allowed range.', and accept 3153600000", async () => {
  const cases: [string, Partial<CachePolicyConfig>][] = [
    ["MinTTL", { MinTTL: -1 }],
    ["DefaultTTL", { MinTTL: 0, DefaultTTL: -1 }],
    ["MaxTTL", { MinTTL: 0, DefaultTTL: 0, MaxTTL: -1 }],
    ["MaxTTL", { MaxTTL: 3_153_600_001 }],
    [
      "DefaultTTL",
      { MinTTL: 0, DefaultTTL: 3_153_600_001, MaxTTL: 3_153_600_000 },
    ],
    [
      "MinTTL",
      {
        MinTTL: 3_153_600_001,
        DefaultTTL: 3_153_600_000,
        MaxTTL: 3_153_600_000,
      },
    ],
  ];
  for (const [member, ttls] of cases) {
    for (const error of await refusals(ttls)) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ${member} is not within allowed range.`,
      });
    }
  }
  const longest = {
    MinTTL: 3_153_600_000,
    DefaultTTL: 3_153_600_000,
    MaxTTL: 3_153_600_000,
  };
  const created = await create(longest);
  expect(created.CachePolicy!.CachePolicyConfig).toMatchObject(longest);
  const { CachePolicy, ETag } = await create();
  const updated = await cloudfront.updateCachePolicy({
    Id: CachePolicy!.Id,
    IfMatch: ETag,
    CachePolicyConfig: {
      ...CachePolicy!.CachePolicyConfig!,
      ...longest,
    },
  });
  expect(updated.CachePolicy!.CachePolicyConfig).toMatchObject(longest);
});

test("with every TTL 0, CreateCachePolicy and UpdateCachePolicy refuse EnableAcceptEncodingGzip or EnableAcceptEncodingBrotli true with InvalidArgument, and accept them with MaxTTL 1", async () => {
  for (const flag of [
    "EnableAcceptEncodingGzip",
    "EnableAcceptEncodingBrotli",
  ] as const) {
    const parameters = { ...NOTHING, [flag]: true };
    const errors = await refusals({
      ...disabled,
      ParametersInCacheKeyAndForwardedToOrigin: parameters,
    });
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ${flag} is invalid for policy with caching disabled.`,
      });
    }
    const enabled = {
      ...disabled,
      MaxTTL: 1,
      ParametersInCacheKeyAndForwardedToOrigin: parameters,
    };
    const created = await create(enabled);
    const original = await create(disabled);
    const updated = await cloudfront.updateCachePolicy({
      Id: original.CachePolicy!.Id,
      IfMatch: original.ETag,
      CachePolicyConfig: {
        ...original.CachePolicy!.CachePolicyConfig!,
        ...enabled,
      },
    });
    for (const policy of [created.CachePolicy!, updated.CachePolicy!]) {
      expect(
        policy.CachePolicyConfig!.ParametersInCacheKeyAndForwardedToOrigin![
          flag
        ],
      ).toBe(true);
    }
  }
});

test("with every TTL 0, CreateCachePolicy and UpdateCachePolicy refuse a header, cookie or query string behaviour other than none with InvalidArgument", async () => {
  const cases: [
    string,
    Partial<
      NonNullable<CachePolicyConfig["ParametersInCacheKeyAndForwardedToOrigin"]>
    >,
  ][] = [
    [
      "HeaderBehavior",
      {
        HeadersConfig: {
          HeaderBehavior: "whitelist",
          Headers: { Quantity: 1, Items: ["x-a"] },
        },
      },
    ],
    ["CookieBehavior", { CookiesConfig: { CookieBehavior: "all" } }],
    [
      "QueryStringBehavior",
      { QueryStringsConfig: { QueryStringBehavior: "all" } },
    ],
  ];
  for (const [member, change] of cases) {
    const errors = await refusals({
      ...disabled,
      ParametersInCacheKeyAndForwardedToOrigin: { ...NOTHING, ...change },
    });
    for (const error of errors) {
      expectError(error, AwsInvalidInputError, {
        code: "InvalidArgument",
        status: 400,
        message: `The parameter ${member} is invalid for policy with caching disabled.`,
      });
    }
  }
});
