import {
  AwsInvalidInputError,
  AwsPreconditionError,
  type UpdateDistributionInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { expect, test } from "vitest";
import {
  CACHING_OPTIMIZED,
  cloudfront,
  distributions,
  retryThrottled,
  failure,
} from "./helpers.ts";

const create = distributions();

test(
  "UpdateDistribution checks nested required members, keeps omitted connection settings and clears collections sent with Quantity zero",
  { timeout: 600_000 },
  async () => {
    const created = await create();
    const Id = created.Distribution!.Id;
    const base = created.Distribution!.DistributionConfig!;
    const defaults = (await cloudfront.getDistributionConfig({ Id }))
      .DistributionConfig!;

    const origin = base.Origins.Items[0]!;
    const set: UpdateDistributionInput["DistributionConfig"] = {
      ...base,
      DefaultRootObject: "index.html",
      Origins: {
        Quantity: 1,
        Items: [
          {
            ...origin,
            OriginPath: "/base",
            CustomHeaders: {
              Quantity: 1,
              Items: [{ HeaderName: "X-Bp-Test", HeaderValue: "1" }],
            },
            ConnectionAttempts: 2,
            ConnectionTimeout: 5,
            CustomOriginConfig: {
              ...origin.CustomOriginConfig!,
              OriginReadTimeout: 45,
              OriginKeepaliveTimeout: 10,
            },
          },
        ],
      },
      DefaultCacheBehavior: {
        ...base.DefaultCacheBehavior,
        Compress: true,
      },
      CacheBehaviors: {
        Quantity: 1,
        Items: [
          {
            ...base.DefaultCacheBehavior,
            PathPattern: "/api/*",
            TargetOriginId: origin.Id,
            ViewerProtocolPolicy: "https-only",
            CachePolicyId: CACHING_OPTIMIZED,
          },
        ],
      },
      CustomErrorResponses: {
        Quantity: 1,
        Items: [
          {
            ErrorCode: 404,
            ResponsePagePath: "/404.html",
            ResponseCode: "404",
            ErrorCachingMinTTL: 30,
          },
        ],
      },
      Logging: {
        Enabled: false,
        IncludeCookies: false,
        Bucket: "",
        Prefix: "",
      },
      PriceClass: "PriceClass_100",
      HttpVersion: "http2and3",
      IsIPV6Enabled: !defaults.IsIPV6Enabled,
      Restrictions: {
        GeoRestriction: {
          RestrictionType: "whitelist",
          Quantity: 1,
          Items: ["GB"],
        },
      },
    };
    for (const [path, code, message] of [
      ["OriginPath", "IllegalUpdate", "The 'originPath' field is missing."],
      [
        "CustomHeaders",
        "IllegalUpdate",
        "The 'OriginCustomHeaders' field is missing.",
      ],
      [
        "CustomOriginConfig.OriginSslProtocols",
        "InvalidArgument",
        "The parameter OriginSslProtocols is required.",
      ],
      [
        "CustomOriginConfig.OriginReadTimeout",
        "IllegalUpdate",
        "OriginReadTimeout is required for updates.",
      ],
      [
        "CustomOriginConfig.OriginKeepaliveTimeout",
        "IllegalUpdate",
        "OriginKeepaliveTimeout is required for updates.",
      ],
      [
        "DefaultCacheBehavior.SmoothStreaming",
        "InvalidArgument",
        "The parameter SmoothStreaming flag is missing.",
      ],
      [
        "DefaultCacheBehavior.Compress",
        "InvalidArgument",
        "The parameter Compress flag is required.",
      ],
      [
        "DefaultCacheBehavior.LambdaFunctionAssociations",
        "InvalidArgument",
        "The parameter Lambda function associations is required.",
      ],
      [
        "DefaultCacheBehavior.FieldLevelEncryptionId",
        "InvalidArgument",
        "The parameter Field level encryption id is required.",
      ],
      [
        "DefaultCacheBehavior.AllowedMethods",
        "InvalidArgument",
        "The parameter Allowed method settings is required.",
      ],
    ] as const) {
      const request = structuredClone(base);
      const [parent, key] = path.split(".");
      const item = request.Origins.Items[0];
      const target =
        parent === "DefaultCacheBehavior"
          ? request.DefaultCacheBehavior
          : parent === "CustomOriginConfig"
            ? item.CustomOriginConfig!
            : item;
      Reflect.deleteProperty(target, key ?? parent);
      expectError(
        await failure(
          retryThrottled(() =>
            cloudfront.updateDistribution({
              Id,
              IfMatch: created.ETag,
              DistributionConfig: request,
            }),
          ),
        ),
        code === "IllegalUpdate" ? AwsPreconditionError : AwsInvalidInputError,
        { code, status: 400, message },
      );
    }
    const first = await retryThrottled(() =>
      cloudfront.updateDistribution({
        Id,
        IfMatch: created.ETag,
        DistributionConfig: set,
      }),
    );
    const withMembers = (await cloudfront.getDistributionConfig({ Id }))
      .DistributionConfig!;
    expect(withMembers.DefaultRootObject).toBe("index.html");
    expect(withMembers.Origins.Items[0]!.OriginPath).toBe("/base");
    expect(withMembers.Origins.Items[0]!.CustomHeaders!.Quantity).toBe(1);
    expect(withMembers.Origins.Items[0]!.ConnectionAttempts).toBe(2);
    expect(withMembers.Origins.Items[0]!.ConnectionTimeout).toBe(5);
    expect(
      withMembers.Origins.Items[0]!.CustomOriginConfig!.OriginReadTimeout,
    ).toBe(45);
    expect(
      withMembers.Origins.Items[0]!.CustomOriginConfig!.OriginKeepaliveTimeout,
    ).toBe(10);
    expect(withMembers.DefaultCacheBehavior.Compress).toBe(true);
    expect(withMembers.CacheBehaviors!.Quantity).toBe(1);
    expect(withMembers.CustomErrorResponses!.Quantity).toBe(1);
    expect(withMembers.PriceClass).toBe("PriceClass_100");
    expect(withMembers.HttpVersion).toBe("http2and3");
    expect(withMembers.IsIPV6Enabled).toBe(!defaults.IsIPV6Enabled);
    expect(withMembers.Restrictions!.GeoRestriction.Quantity).toBe(1);

    const reset: UpdateDistributionInput["DistributionConfig"] =
      structuredClone(defaults);
    // Omit the connection settings and send explicit empty values for
    // the collections and paths that CloudFront requires on update.
    delete reset.Origins.Items[0].ConnectionAttempts;
    delete reset.Origins.Items[0].ConnectionTimeout;
    const second = await retryThrottled(() =>
      cloudfront.updateDistribution({
        Id,
        IfMatch: first.ETag,
        DistributionConfig: reset,
      }),
    );
    const without = (await cloudfront.getDistributionConfig({ Id }))
      .DistributionConfig!;
    expect(second.Distribution!.DistributionConfig).toEqual(without);
    const expected = structuredClone(defaults);
    expected.Origins.Items[0].ConnectionAttempts = 2;
    expected.Origins.Items[0].ConnectionTimeout = 5;
    expect(without).toEqual(expected);
  },
);
