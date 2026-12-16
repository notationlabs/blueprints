import {
  CACHING_DISABLED,
  CACHING_OPTIMIZED,
  cloudfront,
  distributions,
  retryThrottled,
  type DistributionConfig,
  withoutMetadata,
} from "./helpers.ts";
import { beforeAll, expect, test } from "vitest";
import { name } from "../helpers.ts";

const create = distributions();

const bucketDomain = `${name("cf-bucket")}.s3.us-east-1.amazonaws.com`;

// Lists are sent out of any obvious order, so that a read shows whether
// CloudFront keeps, sorts or reorders them.
const sent = {
  DefaultRootObject: "index.html",
  HttpVersion: "http2and3",
  PriceClass: "PriceClass_100",
  IsIPV6Enabled: true,
  Origins: {
    Quantity: 3,
    Items: [
      {
        Id: "web",
        DomainName: "example.com",
        OriginPath: "/app",
        CustomHeaders: {
          Quantity: 3,
          Items: [
            { HeaderName: "X-Zeta", HeaderValue: "z" },
            { HeaderName: "X-Alpha", HeaderValue: "a" },
            { HeaderName: "X-Mid", HeaderValue: "m" },
          ],
        },
        CustomOriginConfig: {
          HTTPPort: 8080,
          HTTPSPort: 8443,
          OriginProtocolPolicy: "match-viewer",
          OriginSslProtocols: {
            Quantity: 3,
            Items: ["TLSv1.2", "TLSv1", "TLSv1.1"],
          },
          OriginReadTimeout: 45,
          OriginKeepaliveTimeout: 30,
        },
        ConnectionAttempts: 2,
        ConnectionTimeout: 5,
        OriginShield: { Enabled: true, OriginShieldRegion: "us-east-1" },
      },
      {
        Id: "bucket",
        DomainName: bucketDomain,
        S3OriginConfig: { OriginAccessIdentity: "" },
      },
      {
        Id: "mid",
        DomainName: "mid.example.com",
        CustomOriginConfig: {
          HTTPPort: 80,
          HTTPSPort: 443,
          OriginProtocolPolicy: "https-only",
        },
      },
    ],
  },
  OriginGroups: {
    Quantity: 1,
    Items: [
      {
        Id: "group",
        FailoverCriteria: {
          StatusCodes: { Quantity: 3, Items: [503, 500, 404] },
        },
        Members: {
          Quantity: 2,
          Items: [{ OriginId: "web" }, { OriginId: "bucket" }],
        },
      },
    ],
  },
  DefaultCacheBehavior: {
    TargetOriginId: "web",
    ViewerProtocolPolicy: "allow-all",
    CachePolicyId: CACHING_OPTIMIZED,
    Compress: true,
    AllowedMethods: {
      Quantity: 7,
      Items: ["POST", "GET", "PUT", "HEAD", "DELETE", "OPTIONS", "PATCH"],
      CachedMethods: { Quantity: 3, Items: ["OPTIONS", "HEAD", "GET"] },
    },
    LambdaFunctionAssociations: { Quantity: 0 },
    FunctionAssociations: { Quantity: 0 },
  },
  CacheBehaviors: {
    Quantity: 2,
    Items: [
      {
        PathPattern: "/z/*",
        TargetOriginId: "group",
        ViewerProtocolPolicy: "https-only",
        CachePolicyId: CACHING_DISABLED,
        AllowedMethods: {
          Quantity: 2,
          Items: ["GET", "HEAD"],
          CachedMethods: { Quantity: 2, Items: ["GET", "HEAD"] },
        },
        LambdaFunctionAssociations: { Quantity: 0 },
        FunctionAssociations: { Quantity: 0 },
      },
      {
        PathPattern: "/a/*",
        TargetOriginId: "bucket",
        ViewerProtocolPolicy: "redirect-to-https",
        CachePolicyId: CACHING_OPTIMIZED,
      },
    ],
  },
  CustomErrorResponses: {
    Quantity: 3,
    Items: [
      { ErrorCode: 500, ErrorCachingMinTTL: 5 },
      {
        ErrorCode: 404,
        ResponsePagePath: "/404.html",
        ResponseCode: "404",
        ErrorCachingMinTTL: 30,
      },
      { ErrorCode: 403, ErrorCachingMinTTL: 10 },
    ],
  },
  Restrictions: {
    GeoRestriction: {
      RestrictionType: "whitelist",
      Quantity: 4,
      Items: ["US", "GB", "DE", "AU"],
    },
  },
} satisfies Partial<DistributionConfig>;

let read: DistributionConfig;
let created: DistributionConfig;
const rereads: DistributionConfig[] = [];

beforeAll(async () => {
  const answer = await create(sent);
  created = answer.Distribution!.DistributionConfig!;
  const got = withoutMetadata(
    await retryThrottled(() =>
      cloudfront.getDistributionConfig({ Id: answer.Distribution!.Id }),
    ),
  );
  read = got.DistributionConfig!;
  for (let i = 0; i < 3; i++) {
    const again = await retryThrottled(() =>
      cloudfront.getDistributionConfig({ Id: answer.Distribution!.Id }),
    );
    rereads.push(again.DistributionConfig!);
  }
}, 300_000);

const origin = (id: string) => read.Origins.Items!.find((o) => o.Id === id)!;

test("CreateDistribution's answer holds the same configuration as GetDistributionConfig", () => {
  function ordered(config: DistributionConfig) {
    const copy = structuredClone(config);
    copy.Origins.Items.sort((a, b) => a.Id.localeCompare(b.Id));
    for (const item of copy.Origins.Items)
      item.CustomHeaders?.Items?.sort((a, b) =>
        a.HeaderName.localeCompare(b.HeaderName),
      );
    copy.Restrictions?.GeoRestriction.Items?.sort();
    return copy;
  }
  for (const result of [created, ...rereads])
    expect(ordered(result)).toEqual(ordered(read));
});

test("the simple top-level members read back as sent", () => {
  expect(read).toMatchObject({
    DefaultRootObject: "index.html",
    HttpVersion: "http2and3",
    PriceClass: "PriceClass_100",
    IsIPV6Enabled: true,
  });
});

test("Origins read back with the same IDs", () => {
  expect(read.Origins.Quantity).toBe(3);
  expect(read.Origins.Items!.map((o) => o.Id).sort()).toEqual([
    "bucket",
    "mid",
    "web",
  ]);
});

test("a custom origin's settings read back as sent, with all CustomHeaders and sorted OriginSslProtocols", () => {
  const web = structuredClone(origin("web"));
  web.CustomHeaders!.Items!.sort((a, b) =>
    a.HeaderName.localeCompare(b.HeaderName),
  );
  expect(web).toEqual({
    Id: "web",
    DomainName: "example.com",
    OriginPath: "/app",
    CustomHeaders: {
      Quantity: 3,
      Items: [
        { HeaderName: "X-Alpha", HeaderValue: "a" },
        { HeaderName: "X-Mid", HeaderValue: "m" },
        { HeaderName: "X-Zeta", HeaderValue: "z" },
      ],
    },
    CustomOriginConfig: {
      HTTPPort: 8080,
      HTTPSPort: 8443,
      OriginProtocolPolicy: "match-viewer",
      OriginSslProtocols: {
        Quantity: 3,
        Items: ["TLSv1", "TLSv1.1", "TLSv1.2"],
      },
      OriginReadTimeout: 45,
      OriginKeepaliveTimeout: 30,
    },
    ConnectionAttempts: 2,
    ConnectionTimeout: 5,
    OriginShield: { Enabled: true, OriginShieldRegion: "us-east-1" },
    OriginAccessControlId: "",
  });
});

test("an S3 origin with an empty OriginAccessIdentity reads back with OriginReadTimeout 30 added to S3OriginConfig, and the defaults of the other origin members", () => {
  expect(origin("bucket")).toEqual({
    Id: "bucket",
    DomainName: bucketDomain,
    OriginPath: "",
    CustomHeaders: { Quantity: 0 },
    S3OriginConfig: { OriginAccessIdentity: "", OriginReadTimeout: 30 },
    ConnectionAttempts: 3,
    ConnectionTimeout: 10,
    OriginShield: { Enabled: false },
    OriginAccessControlId: "",
  });
});

test("a custom origin with only the required CustomOriginConfig members reads back with their defaults, OriginSslProtocols TLSv1, TLSv1.1 and TLSv1.2", () => {
  expect(origin("mid").CustomOriginConfig).toEqual({
    HTTPPort: 80,
    HTTPSPort: 443,
    OriginProtocolPolicy: "https-only",
    OriginSslProtocols: {
      Quantity: 3,
      Items: ["TLSv1", "TLSv1.1", "TLSv1.2"],
    },
    OriginReadTimeout: 30,
    OriginKeepaliveTimeout: 5,
  });
});

test("an origin group reads back as sent, with its StatusCodes and Members in the order sent and SelectionCriteria default added", () => {
  expect(read.OriginGroups).toEqual({
    Quantity: 1,
    Items: [
      {
        ...sent.OriginGroups.Items[0],
        SelectionCriteria: "default",
      },
    ],
  });
});

test("CacheBehaviors read back in the order sent", () => {
  expect(read.CacheBehaviors!.Items!.map((b) => b.PathPattern)).toEqual([
    "/z/*",
    "/a/*",
  ]);
  expect(read.CacheBehaviors!.Items![0]).toMatchObject({
    TargetOriginId: "group",
    ViewerProtocolPolicy: "https-only",
    CachePolicyId: CACHING_DISABLED,
  });
  expect(read.CacheBehaviors!.Items![1]).toMatchObject({
    TargetOriginId: "bucket",
    ViewerProtocolPolicy: "redirect-to-https",
    CachePolicyId: CACHING_OPTIMIZED,
  });
});

test("AllowedMethods and CachedMethods read back in an order of CloudFront's, not the order sent nor sorted", () => {
  expect(read.DefaultCacheBehavior.AllowedMethods).toEqual({
    Quantity: 7,
    Items: ["HEAD", "DELETE", "POST", "GET", "OPTIONS", "PUT", "PATCH"],
    CachedMethods: { Quantity: 3, Items: ["HEAD", "GET", "OPTIONS"] },
  });
  expect(read.CacheBehaviors!.Items![0]!.AllowedMethods).toEqual({
    Quantity: 2,
    Items: ["HEAD", "GET"],
    CachedMethods: { Quantity: 2, Items: ["HEAD", "GET"] },
  });
});

test("a cache behaviour without AllowedMethods reads back with HEAD and GET", () => {
  expect(read.CacheBehaviors!.Items![1]!.AllowedMethods).toEqual({
    Quantity: 2,
    Items: ["HEAD", "GET"],
    CachedMethods: { Quantity: 2, Items: ["HEAD", "GET"] },
  });
});

test("the function-free associations read back as Quantity 0, and a behaviour that left them out reads back with them as Quantity 0", () => {
  for (const behavior of [
    read.DefaultCacheBehavior,
    ...read.CacheBehaviors!.Items!,
  ]) {
    expect(behavior.LambdaFunctionAssociations).toEqual({ Quantity: 0 });
    expect(behavior.FunctionAssociations).toEqual({ Quantity: 0 });
  }
});

test("CustomErrorResponses read back sorted by ErrorCode, with ResponsePagePath and ResponseCode empty where they weren't sent", () => {
  expect(read.CustomErrorResponses).toEqual({
    Quantity: 3,
    Items: [
      {
        ErrorCode: 403,
        ResponsePagePath: "",
        ResponseCode: "",
        ErrorCachingMinTTL: 10,
      },
      {
        ErrorCode: 404,
        ResponsePagePath: "/404.html",
        ResponseCode: "404",
        ErrorCachingMinTTL: 30,
      },
      {
        ErrorCode: 500,
        ResponsePagePath: "",
        ResponseCode: "",
        ErrorCachingMinTTL: 5,
      },
    ],
  });
});

test("GeoRestriction locations read back with the same codes", () => {
  expect(read.Restrictions!.GeoRestriction).toMatchObject({
    RestrictionType: "whitelist",
    Quantity: 4,
  });
  expect([...read.Restrictions!.GeoRestriction.Items!].sort()).toEqual([
    "AU",
    "DE",
    "GB",
    "US",
  ]);
});
