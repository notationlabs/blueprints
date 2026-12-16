import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  cloudfront,
  createRefused,
  failure,
  NOTHING,
  policies,
  type OriginRequestPolicyConfig,
} from "./helpers.ts";

const create = policies();

const malformed = (message: string) => ({
  code: "MalformedXML",
  kind: "invalid input",
  status: 400,
  message,
});
const missing = (path: string) =>
  malformed(
    `1 validation error detected: Value null at 'originRequestPolicyConfig.${path}' failed to satisfy constraint: Member must not be null`,
  );

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy without Name, a *Config, its behaviour or list Quantity are sent by the SDK and refused with MalformedXML", async () => {
  const policy = await create();
  const { Id, OriginRequestPolicyConfig } = policy.OriginRequestPolicy!;
  const cases: [Partial<OriginRequestPolicyConfig>, string][] = [
    [{ ...NOTHING }, "name"],
    [
      {
        Name: name("orp"),
        ...NOTHING,
        HeadersConfig: {
          HeaderBehavior: "whitelist",
          Headers: { Items: ["x-a"] } as never,
        },
      },
      "headersConfig.headers.quantity",
    ],
    [
      {
        Name: name("orp"),
        ...NOTHING,
        CookiesConfig: {
          CookieBehavior: "whitelist",
          Cookies: { Items: ["x-a"] } as never,
        },
      },
      "cookiesConfig.cookies.quantity",
    ],
    [
      {
        Name: name("orp"),
        ...NOTHING,
        QueryStringsConfig: {
          QueryStringBehavior: "whitelist",
          QueryStrings: { Items: ["x-a"] } as never,
        },
      },
      "queryStringsConfig.queryStrings.quantity",
    ],
    [
      { Name: name("orp"), ...NOTHING, HeadersConfig: undefined },
      "headersConfig",
    ],
    [
      { Name: name("orp"), ...NOTHING, CookiesConfig: undefined },
      "cookiesConfig",
    ],
    [
      { Name: name("orp"), ...NOTHING, QueryStringsConfig: undefined },
      "queryStringsConfig",
    ],
    [
      { Name: name("orp"), ...NOTHING, HeadersConfig: {} as never },
      "headersConfig.headerBehavior",
    ],
    [
      { Name: name("orp"), ...NOTHING, CookiesConfig: {} as never },
      "cookiesConfig.cookieBehavior",
    ],
    [
      { Name: name("orp"), ...NOTHING, QueryStringsConfig: {} as never },
      "queryStringsConfig.queryStringBehavior",
    ],
  ];
  for (const [config, path] of cases) {
    expectError(
      await failure(createRefused(config)),
      AwsInvalidInputError,
      missing(path),
    );
    expectError(
      await failure(
        cloudfront.updateOriginRequestPolicy({
          Id,
          IfMatch: policy.ETag,
          OriginRequestPolicyConfig: {
            ...config,
            ...(path !== "name" && { Name: OriginRequestPolicyConfig!.Name }),
          } as never,
        }),
      ),
      AwsInvalidInputError,
      missing(path),
    );
  }
});

test("CreateOriginRequestPolicy and UpdateOriginRequestPolicy with a behaviour outside the enum are refused with MalformedXML naming the allowed values", async () => {
  const policy = await create();
  const { Id, OriginRequestPolicyConfig } = policy.OriginRequestPolicy!;
  const cases: [Partial<OriginRequestPolicyConfig>, string, string][] = [
    [
      { HeadersConfig: { HeaderBehavior: "bogus" as never } },
      "headersConfig.headerBehavior",
      "whitelist, allViewer, allViewerAndWhitelistCloudFront, none, allExcept",
    ],
    [
      { CookiesConfig: { CookieBehavior: "bogus" as never } },
      "cookiesConfig.cookieBehavior",
      "{values}",
    ],
    [
      { QueryStringsConfig: { QueryStringBehavior: "bogus" as never } },
      "queryStringsConfig.queryStringBehavior",
      "{values}",
    ],
  ];
  for (const [overrides, path, values] of cases) {
    const error = malformed(
      `1 validation error detected: Value 'bogus' at 'originRequestPolicyConfig.${path}' failed to satisfy constraint: Member must satisfy enum value set: [${values}]`,
    );
    expectError(
      await failure(
        createRefused({ Name: name("orp"), ...NOTHING, ...overrides }),
      ),
      AwsInvalidInputError,
      error,
    );
    expectError(
      await failure(
        cloudfront.updateOriginRequestPolicy({
          Id,
          IfMatch: policy.ETag,
          OriginRequestPolicyConfig: {
            ...OriginRequestPolicyConfig,
            ...overrides,
          },
        }),
      ),
      AwsInvalidInputError,
      error,
    );
  }
});
