import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  failure,
  noHeaderConfig,
  type Config,
  cors,
  FIRST_ETAG,
  policies,
  withoutMetadata,
} from "./helpers.ts";

const create = policies();

// A config that sets every member.
const full = (): Config => ({
  Name: name("rhp"),
  Comment: "a comment",
  CorsConfig: {
    AccessControlAllowOrigins: {
      Quantity: 2,
      Items: ["https://a.example.com", "*.b.example.com"],
    },
    AccessControlAllowHeaders: { Quantity: 1, Items: ["x-a"] },
    AccessControlAllowMethods: { Quantity: 2, Items: ["GET", "POST"] },
    AccessControlAllowCredentials: true,
    AccessControlExposeHeaders: { Quantity: 1, Items: ["x-e"] },
    AccessControlMaxAgeSec: 600,
    OriginOverride: true,
  },
  SecurityHeadersConfig: {
    XSSProtection: {
      Override: true,
      Protection: true,
      ReportUri: "https://r.example.com/report",
    },
    FrameOptions: { Override: true, FrameOption: "DENY" },
    ReferrerPolicy: { Override: false, ReferrerPolicy: "same-origin" },
    ContentSecurityPolicy: {
      Override: true,
      ContentSecurityPolicy: "default-src 'self'",
    },
    ContentTypeOptions: { Override: true },
    StrictTransportSecurity: {
      Override: true,
      IncludeSubdomains: true,
      Preload: true,
      AccessControlMaxAgeSec: 31536000,
    },
  },
  ServerTimingHeadersConfig: { Enabled: true, SamplingRate: 50.5 },
  CustomHeadersConfig: {
    Quantity: 1,
    Items: [{ Header: "x-custom", Value: "v", Override: false }],
  },
  RemoveHeadersConfig: { Quantity: 1, Items: [{ Header: "Server" }] },
});

test("CreateResponseHeadersPolicy answers with the new policy's Id, LastModifiedTime, config, ETag and Location, and GetResponseHeadersPolicy and GetResponseHeadersPolicyConfig at once return the same config and ETag", async () => {
  const sent = full();
  const before = Date.now();
  const created = withoutMetadata(await create(sent, { exact: true }));
  const { Id, LastModifiedTime } = created.ResponseHeadersPolicy;
  expect(Id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );
  expect(LastModifiedTime.getTime()).toBeGreaterThan(before - 60_000);
  expect(created).toEqual({
    ResponseHeadersPolicy: {
      Id,
      LastModifiedTime,
      ResponseHeadersPolicyConfig: sent,
    },
    ETag: FIRST_ETAG,
    // The path says response-header-policy, not response-headers-policy.
    Location: `https://cloudfront.amazonaws.com/2020-05-31/response-header-policy/${Id}`,
  });

  expect(
    withoutMetadata(await cloudfront.getResponseHeadersPolicy({ Id })),
  ).toEqual({
    ResponseHeadersPolicy: {
      Id,
      LastModifiedTime,
      ResponseHeadersPolicyConfig: sent,
    },
    ETag: FIRST_ETAG,
  });
  expect(
    withoutMetadata(await cloudfront.getResponseHeadersPolicyConfig({ Id })),
  ).toEqual({ ResponseHeadersPolicyConfig: sent, ETag: FIRST_ETAG });
});

test("every new policy has the same first ETag", async () => {
  const a = await create();
  const b = await create({ Comment: "another config" });
  expect(a.ResponseHeadersPolicy.Id).not.toBe(b.ResponseHeadersPolicy.Id);
  expect(a.ETag).toBe(FIRST_ETAG);
  expect(b.ETag).toBe(FIRST_ETAG);
});

test("a policy created without Comment has no Comment in the answers of CreateResponseHeadersPolicy, GetResponseHeadersPolicy, GetResponseHeadersPolicyConfig and ListResponseHeadersPolicies", async () => {
  const created = await create();
  const { Id } = created.ResponseHeadersPolicy;
  const get = await cloudfront.getResponseHeadersPolicy({ Id });
  const config = await cloudfront.getResponseHeadersPolicyConfig({ Id });
  const listed = await cloudfront.listResponseHeadersPolicies({
    Type: "custom",
  });
  const item = listed.ResponseHeadersPolicyList.Items!.find(
    (i) => i.ResponseHeadersPolicy.Id === Id,
  )!;
  for (const answer of [
    created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
    get.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
    config.ResponseHeadersPolicyConfig,
    item.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
  ]) {
    expect(answer).not.toHaveProperty("Comment");
    expect(answer).not.toHaveProperty("RemoveHeadersConfig");
  }
});

test("a policy needs at least one of the five header configs: CreateResponseHeadersPolicy with none is refused with InvalidArgument, and an empty RemoveHeadersConfig is enough, and the reads leave out the header configs that weren't sent", async () => {
  const Name = name("rhp");
  expectError(
    await failure(
      cloudfront.createResponseHeadersPolicy({
        ResponseHeadersPolicyConfig: { Name },
      }),
    ),
    AwsInvalidInputError,
    noHeaderConfig,
  );
  const listed = await cloudfront.listResponseHeadersPolicies({
    Type: "custom",
  });
  expect(
    listed.ResponseHeadersPolicyList.Items?.map(
      (item) => item.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
    ) ?? [],
  ).not.toContain(Name);
  const created = await create(
    { Name, RemoveHeadersConfig: { Quantity: 0 } },
    { exact: true },
  );
  const expected = { Name, RemoveHeadersConfig: { Quantity: 0, Items: [] } };
  expect(created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig).toEqual(
    expected,
  );
  // The reads leave out each header config that wasn't sent.
  expect(
    (
      await cloudfront.getResponseHeadersPolicy({
        Id: created.ResponseHeadersPolicy.Id,
      })
    ).ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
  ).toEqual(expected);
  expect(
    (
      await cloudfront.getResponseHeadersPolicyConfig({
        Id: created.ResponseHeadersPolicy.Id,
      })
    ).ResponseHeadersPolicyConfig,
  ).toEqual(expected);
});

test("reads return a list sent as Quantity 0 without Items with Items [], and an omitted AccessControlExposeHeaders as Quantity 0 without Items", async () => {
  const created = await create({
    CorsConfig: cors(),
    CustomHeadersConfig: { Quantity: 0 },
    RemoveHeadersConfig: { Quantity: 0 },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const expected = {
    CorsConfig: { ...cors(), AccessControlExposeHeaders: { Quantity: 0 } },
    CustomHeadersConfig: { Quantity: 0, Items: [] },
    RemoveHeadersConfig: { Quantity: 0, Items: [] },
  };
  expect(
    created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig,
  ).toMatchObject(expected);
  const config = (await cloudfront.getResponseHeadersPolicyConfig({ Id }))
    .ResponseHeadersPolicyConfig;
  expect(config).toMatchObject(expected);
  expect(config.CorsConfig!.AccessControlExposeHeaders).toEqual({
    Quantity: 0,
  });
});

test("reads return each security header that SecurityHeadersConfig leaves out as an empty object", async () => {
  const created = await create({
    SecurityHeadersConfig: { ContentTypeOptions: { Override: true } },
  });
  const { Id } = created.ResponseHeadersPolicy;
  const expected = {
    XSSProtection: {},
    FrameOptions: {},
    ReferrerPolicy: {},
    ContentSecurityPolicy: {},
    ContentTypeOptions: { Override: true },
    StrictTransportSecurity: {},
  };
  expect(
    created.ResponseHeadersPolicy.ResponseHeadersPolicyConfig
      .SecurityHeadersConfig,
  ).toEqual(expected);
  expect(
    (await cloudfront.getResponseHeadersPolicy({ Id })).ResponseHeadersPolicy
      .ResponseHeadersPolicyConfig.SecurityHeadersConfig,
  ).toEqual(expected);
  expect(
    (await cloudfront.getResponseHeadersPolicyConfig({ Id }))
      .ResponseHeadersPolicyConfig.SecurityHeadersConfig,
  ).toEqual(expected);
});
