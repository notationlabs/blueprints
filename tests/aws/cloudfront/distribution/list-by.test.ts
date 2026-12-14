import {
  cloudfront,
  destroyDistribution,
  failure,
  minimalConfig,
  retryThrottled,
} from "./helpers.ts";
import { afterAll, beforeAll, expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name, sdk } from "../helpers.ts";

// The calls ListDistributionsByCachePolicyId, ...ByOriginRequestPolicyId and
// ...ByResponseHeadersPolicyId refuse a managed policy's ID (see
// list-by-not-found.test.ts), so the distributions use custom policies, which
// are free.

let cachePolicyId: string;
let originRequestPolicyId: string;
let responseHeadersPolicyId: string;
// `direct` sets ConnectionMode to direct; `implicit` leaves it out.
let direct: { Id: string; ARN: string };
let implicit: { Id: string; ARN: string };
let accountId: string;

beforeAll(async () => {
  cachePolicyId = (
    await retryThrottled(() =>
      sdk.createCachePolicy({
        CachePolicyConfig: {
          Name: name("lbcp"),
          MinTTL: 1,
          DefaultTTL: 100,
          MaxTTL: 1000,
          ParametersInCacheKeyAndForwardedToOrigin: {
            EnableAcceptEncodingGzip: false,
            HeadersConfig: { HeaderBehavior: "none" },
            CookiesConfig: { CookieBehavior: "none" },
            QueryStringsConfig: { QueryStringBehavior: "none" },
          },
        },
      }),
    )
  ).CachePolicy!.Id!;
  originRequestPolicyId = (
    await retryThrottled(() =>
      sdk.createOriginRequestPolicy({
        OriginRequestPolicyConfig: {
          Name: name("lborp"),
          HeadersConfig: { HeaderBehavior: "none" },
          CookiesConfig: { CookieBehavior: "none" },
          QueryStringsConfig: { QueryStringBehavior: "none" },
        },
      }),
    )
  ).OriginRequestPolicy!.Id!;
  responseHeadersPolicyId = (
    await retryThrottled(() =>
      sdk.createResponseHeadersPolicy({
        ResponseHeadersPolicyConfig: {
          Name: name("lbrhp"),
          CustomHeadersConfig: {
            Quantity: 1,
            Items: [{ Header: "x-bp-test", Value: "1", Override: true }],
          },
        },
      }),
    )
  ).ResponseHeadersPolicy!.Id!;

  const create = async (connectionMode: boolean) => {
    const config = minimalConfig({
      DefaultCacheBehavior: {
        TargetOriginId: "origin",
        ViewerProtocolPolicy: "redirect-to-https",
        CachePolicyId: cachePolicyId,
        OriginRequestPolicyId: originRequestPolicyId,
        ResponseHeadersPolicyId: responseHeadersPolicyId,
      },
      ...(connectionMode ? { ConnectionMode: "direct" as const } : {}),
    });
    const answer = await retryThrottled(() =>
      cloudfront.createDistribution({ DistributionConfig: config }),
    );
    created.push(answer.Distribution!.Id);
    return { Id: answer.Distribution!.Id, ARN: answer.Distribution!.ARN };
  };
  direct = await create(true);
  implicit = await create(false);
  accountId = direct.ARN.split(":")[4]!;
}, 300_000);

const created: string[] = [];

afterAll(async () => {
  await Promise.all(created.map((Id) => destroyDistribution(Id)));
  const removals: Promise<unknown>[] = [];
  if (cachePolicyId) {
    removals.push(
      retryThrottled(async () => {
        const { ETag } = await sdk.getCachePolicy({ Id: cachePolicyId });
        await sdk.deleteCachePolicy({ Id: cachePolicyId, IfMatch: ETag });
      }),
    );
  }
  if (originRequestPolicyId) {
    removals.push(
      retryThrottled(async () => {
        const { ETag } = await sdk.getOriginRequestPolicy({
          Id: originRequestPolicyId,
        });
        await sdk.deleteOriginRequestPolicy({
          Id: originRequestPolicyId,
          IfMatch: ETag,
        });
      }),
    );
  }
  if (responseHeadersPolicyId) {
    removals.push(
      retryThrottled(async () => {
        const { ETag } = await sdk.getResponseHeadersPolicy({
          Id: responseHeadersPolicyId,
        });
        await sdk.deleteResponseHeadersPolicy({
          Id: responseHeadersPolicyId,
          IfMatch: ETag,
        });
      }),
    );
  }
  await Promise.all(removals);
}, 1_800_000);

type IdList = {
  Marker: string;
  NextMarker?: string;
  MaxItems: number;
  IsTruncated: boolean;
  Quantity: number;
  Items?: string[];
};

// Lists the IDs one page of MaxItems 1 at a time, and checks each page.
async function pageIds(
  list: (page: {
    MaxItems: number;
    Marker?: string;
  }) => Promise<{ DistributionIdList: IdList }>,
) {
  const first = (await retryThrottled(() => list({ MaxItems: 1 })))
    .DistributionIdList;
  expect(first).toEqual({
    Marker: "",
    MaxItems: 1,
    IsTruncated: true,
    Quantity: 1,
    Items: [expect.any(String)],
    NextMarker: first.Items![0],
  });
  const second = (
    await retryThrottled(() => list({ MaxItems: 1, Marker: first.NextMarker! }))
  ).DistributionIdList;
  expect(second).toEqual({
    Marker: first.NextMarker,
    MaxItems: 1,
    IsTruncated: false,
    Quantity: 1,
    Items: [expect.any(String)],
  });
  const all = (await retryThrottled(() => list({ MaxItems: 100 })))
    .DistributionIdList;
  expect(all).toEqual({
    Marker: "",
    MaxItems: 100,
    IsTruncated: false,
    Quantity: 2,
    Items: expect.any(Array),
  });
  expect([...all.Items!].sort()).toEqual([direct.Id, implicit.Id].sort());
  return [first.Items![0], second.Items![0]].sort();
}

test("ListDistributionsByCachePolicyId answers the IDs of the distributions that use a custom cache policy, a page of MaxItems at a time", async () => {
  const ids = await pageIds((page) =>
    cloudfront.listDistributionsByCachePolicyId({
      CachePolicyId: cachePolicyId,
      ...page,
    }),
  );
  expect(ids).toEqual([direct.Id, implicit.Id].sort());
});

test("ListDistributionsByOriginRequestPolicyId answers the IDs of the distributions that use a custom origin request policy, a page of MaxItems at a time", async () => {
  const ids = await pageIds((page) =>
    cloudfront.listDistributionsByOriginRequestPolicyId({
      OriginRequestPolicyId: originRequestPolicyId,
      ...page,
    }),
  );
  expect(ids).toEqual([direct.Id, implicit.Id].sort());
});

test("ListDistributionsByResponseHeadersPolicyId answers the IDs of the distributions that use a custom response headers policy, a page of MaxItems at a time", async () => {
  const ids = await pageIds((page) =>
    cloudfront.listDistributionsByResponseHeadersPolicyId({
      ResponseHeadersPolicyId: responseHeadersPolicyId,
      ...page,
    }),
  );
  expect(ids).toEqual([direct.Id, implicit.Id].sort());
});

type Summary = {
  Id: string;
  ARN: string;
  ConnectionMode?: string;
  WebACLId: string;
  DefaultCacheBehavior: { CachePolicyId?: string };
};
type SummaryList = {
  Marker: string;
  NextMarker?: string;
  MaxItems: number;
  IsTruncated: boolean;
  Quantity: number;
  Items?: Summary[];
};

// Lists every page of 100 and returns the summaries.
async function everySummary(
  list: (page: {
    MaxItems: number;
    Marker?: string;
  }) => Promise<{ DistributionList: SummaryList }>,
) {
  const items: Summary[] = [];
  let Marker: string | undefined;
  for (;;) {
    const page = (await retryThrottled(() => list({ MaxItems: 100, Marker })))
      .DistributionList;
    items.push(...(page.Items ?? []));
    if (!page.IsTruncated) return items;
    Marker = page.NextMarker;
  }
}

test("ListDistributionsByConnectionMode direct answers the summaries of the distributions with ConnectionMode direct, including one created without ConnectionMode, a page of MaxItems at a time", async () => {
  const items = await everySummary((page) =>
    cloudfront.listDistributionsByConnectionMode({
      ConnectionMode: "direct",
      ...page,
    }),
  );
  for (const mine of [direct, implicit]) {
    const summary = items.find((item) => item.Id === mine.Id);
    expect(summary).toMatchObject({
      Id: mine.Id,
      ARN: mine.ARN,
      ConnectionMode: "direct",
      DefaultCacheBehavior: { CachePolicyId: cachePolicyId },
    });
  }
  expect(items.every((item) => item.ConnectionMode === "direct")).toBe(true);

  // A page of MaxItems 1 ends at its item's ID, which is the next page's
  // Marker.
  const first = (
    await retryThrottled(() =>
      cloudfront.listDistributionsByConnectionMode({
        ConnectionMode: "direct",
        MaxItems: 1,
      }),
    )
  ).DistributionList;
  expect(first).toMatchObject({
    Marker: "",
    MaxItems: 1,
    IsTruncated: items.length > 1,
    Quantity: 1,
  });
  expect(first.NextMarker).toBe(first.Items![0]!.Id);
  const second = (
    await retryThrottled(() =>
      cloudfront.listDistributionsByConnectionMode({
        ConnectionMode: "direct",
        MaxItems: 1,
        Marker: first.NextMarker!,
      }),
    )
  ).DistributionList;
  expect(second).toMatchObject({
    Marker: first.NextMarker,
    MaxItems: 1,
    Quantity: 1,
  });
  expect(second.Items![0]!.Id).not.toBe(first.Items![0]!.Id);
});

test("ListDistributionsByConnectionMode with MaxItems 0 answers no items, IsTruncated true and no NextMarker", async () => {
  const { DistributionList } = await retryThrottled(() =>
    cloudfront.listDistributionsByConnectionMode({
      ConnectionMode: "direct",
      MaxItems: 0,
    }),
  );
  expect(DistributionList).toEqual({
    Marker: "",
    MaxItems: 0,
    IsTruncated: true,
    Quantity: 0,
  });
});

test("ListDistributionsByWebACLId null answers the summaries of the distributions without a web ACL", async () => {
  const items = await everySummary((page) =>
    cloudfront.listDistributionsByWebACLId({ WebACLId: "null", ...page }),
  );
  for (const mine of [direct, implicit]) {
    expect(items.find((item) => item.Id === mine.Id)).toMatchObject({
      Id: mine.Id,
      ARN: mine.ARN,
      WebACLId: "",
    });
  }
  expect(items.every((item) => item.WebACLId === "")).toBe(true);
});

test("ListDistributionsByOwnedResource refuses a distribution's ARN and a custom cache policy's ARN with InvalidArgument 'Invalid parameter received. Resource Type'", async () => {
  const refused = {
    kind: "invalid input",
    code: "InvalidArgument",
    status: 400,
    message: "Invalid parameter received. Resource Type",
  };
  for (const ResourceArn of [
    direct.ARN,
    `arn:aws:cloudfront::${accountId}:cache-policy/${cachePolicyId}`,
  ]) {
    const error = await failure(
      retryThrottled(() =>
        cloudfront.listDistributionsByOwnedResource({ ResourceArn }),
      ),
    );
    expectError(error, AwsInvalidInputError, refused);
  }
});
