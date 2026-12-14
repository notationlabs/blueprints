import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  type UpdateCachePolicyInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  type CachePolicyConfig,
  cloudfront,
  config,
  failure,
  NOTHING,
  policies,
} from "./helpers.ts";

const create = policies();
let target: Awaited<ReturnType<typeof create>>;
beforeAll(async () => {
  target = await create();
});

// A config without the member at `path`, a dotted path in the config.
function without(path: string): UpdateCachePolicyInput["CachePolicyConfig"] {
  const sent = structuredClone(config()) as Record<string, unknown>;
  const keys = path.split(".");
  let parent = sent;
  for (const key of keys.slice(0, -1)) {
    parent = parent[key] as Record<string, unknown>;
  }
  delete parent[keys.at(-1)!];
  return sent as never;
}

// The error that CreateCachePolicy and UpdateCachePolicy give for `sent`.
async function failures(sent: CachePolicyConfig) {
  const { CachePolicy, ETag } = target;
  const update: UpdateCachePolicyInput = {
    Id: CachePolicy!.Id,
    IfMatch: ETag,
    CachePolicyConfig: sent as UpdateCachePolicyInput["CachePolicyConfig"],
  };
  return [
    await failure(cloudfront.createCachePolicy({ CachePolicyConfig: sent })),
    await failure(cloudfront.updateCachePolicy(update)),
  ];
}

test("CreateCachePolicy and UpdateCachePolicy without Name or MinTTL are sent by the SDK and refused with MalformedXML", async () => {
  for (const member of ["Name", "MinTTL"]) {
    const path = member === "Name" ? "name" : "minTTL";
    for (const error of await failures(without(member))) {
      expectError(error, AwsInvalidInputError, {
        code: "MalformedXML",
        status: 400,
        message: `1 validation error detected: Value null at 'cachePolicyConfig.${path}' failed to satisfy constraint: Member must not be null`,
      });
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy without EnableAcceptEncodingGzip, a *Config or its behaviour are refused with MalformedXML", async () => {
  const members = [
    "EnableAcceptEncodingGzip",
    "HeadersConfig",
    "HeadersConfig.HeaderBehavior",
    "CookiesConfig",
    "CookiesConfig.CookieBehavior",
    "QueryStringsConfig",
    "QueryStringsConfig.QueryStringBehavior",
  ];
  for (const member of members) {
    const sent = without(`ParametersInCacheKeyAndForwardedToOrigin.${member}`);
    for (const error of await failures(sent)) {
      expectError(error, AwsInvalidInputError, {
        code: "MalformedXML",
        status: 400,
      });
      expect(error.message).toContain("Member must not be null");
    }
  }
});

test("UpdateCachePolicy without DefaultTTL, MaxTTL or ParametersInCacheKeyAndForwardedToOrigin is refused with InvalidArgument 'The parameter {name} is required.'", async () => {
  const { CachePolicy, ETag } = target;
  for (const member of [
    "DefaultTTL",
    "MaxTTL",
    "ParametersInCacheKeyAndForwardedToOrigin",
  ]) {
    const error = await failure(
      cloudfront.updateCachePolicy({
        Id: CachePolicy!.Id,
        IfMatch: ETag,
        CachePolicyConfig: without(member),
      }),
    );
    expectError(error, AwsInvalidInputError, {
      code: "InvalidArgument",
      status: 400,
      message: `The parameter ${member} is required.`,
    });
  }
});

test("CreateCachePolicy and UpdateCachePolicy with a behaviour outside the enum are refused with MalformedXML naming the allowed values", async () => {
  for (const change of [
    { HeadersConfig: { HeaderBehavior: "allViewer" as never } },
    { CookiesConfig: { CookieBehavior: "allViewer" as never } },
    { QueryStringsConfig: { QueryStringBehavior: "allViewer" as never } },
  ]) {
    const sent = config({
      ParametersInCacheKeyAndForwardedToOrigin: {
        ...NOTHING,
        ...change,
      },
    });
    for (const error of await failures(sent)) {
      expectError(error, AwsInvalidInputError, {
        code: "MalformedXML",
        status: 400,
        message:
          "1 validation error detected: Value '{value}' at '{path}' failed to satisfy constraint: Member must satisfy enum value set: [{values}]",
      });
      expect(error.message).toContain("'allViewer'");
    }
  }
});

test("CreateCachePolicy and UpdateCachePolicy require Quantity in each list of names", async () => {
  const list = { Items: ["x-a"] } as never;
  for (const change of [
    { HeadersConfig: { HeaderBehavior: "whitelist", Headers: list } },
    { CookiesConfig: { CookieBehavior: "whitelist", Cookies: list } },
    {
      QueryStringsConfig: {
        QueryStringBehavior: "whitelist",
        QueryStrings: list,
      },
    },
  ] as const) {
    const sent = config({
      ParametersInCacheKeyAndForwardedToOrigin: { ...NOTHING, ...change },
    });
    for (const error of await failures(sent)) {
      expectError(error, AwsInvalidInputError, {
        code: "MalformedXML",
        status: 400,
      });
      expect(error.message).toContain(
        ".quantity' failed to satisfy constraint: Member must not be null",
      );
    }
  }
});
