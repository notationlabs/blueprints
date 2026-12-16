import { setTimeout as sleep } from "node:timers/promises";
import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  type Config,
  cloudfront,
  cors,
  failure,
  policies,
  readConfig,
} from "./helpers.ts";

const create = policies();

// A config that sets every member that the API model marks as required, in
// every header config.
const complete = (): Config => ({
  Name: name("rhp"),
  CorsConfig: cors({ AccessControlExposeHeaders: { Quantity: 0 } }),
  SecurityHeadersConfig: {
    XSSProtection: { Override: false, Protection: true },
    FrameOptions: { Override: false, FrameOption: "DENY" },
    ReferrerPolicy: { Override: false, ReferrerPolicy: "same-origin" },
    ContentSecurityPolicy: {
      Override: false,
      ContentSecurityPolicy: "default-src 'self'",
    },
    ContentTypeOptions: { Override: false },
    StrictTransportSecurity: { Override: false, AccessControlMaxAgeSec: 60 },
  },
  ServerTimingHeadersConfig: { Enabled: true, SamplingRate: 1 },
  CustomHeadersConfig: {
    Quantity: 1,
    Items: [{ Header: "x-a", Value: "a", Override: false }],
  },
  RemoveHeadersConfig: { Quantity: 1, Items: [{ Header: "x-b" }] },
});

// The members that the API model marks as required, as paths in the config,
// and the path that CloudFront's message names for each.
const required: [string, string][] = [
  ["Name", "name"],
  [
    "CorsConfig.AccessControlAllowOrigins",
    "corsConfig.accessControlAllowOrigins",
  ],
  [
    "CorsConfig.AccessControlAllowOrigins.Quantity",
    "corsConfig.accessControlAllowOrigins.quantity",
  ],
  [
    "CorsConfig.AccessControlAllowOrigins.Items",
    "corsConfig.accessControlAllowOrigins.items",
  ],
  [
    "CorsConfig.AccessControlAllowHeaders",
    "corsConfig.accessControlAllowHeaders",
  ],
  [
    "CorsConfig.AccessControlAllowHeaders.Quantity",
    "corsConfig.accessControlAllowHeaders.quantity",
  ],
  [
    "CorsConfig.AccessControlAllowHeaders.Items",
    "corsConfig.accessControlAllowHeaders.items",
  ],
  [
    "CorsConfig.AccessControlAllowMethods",
    "corsConfig.accessControlAllowMethods",
  ],
  [
    "CorsConfig.AccessControlAllowMethods.Quantity",
    "corsConfig.accessControlAllowMethods.quantity",
  ],
  [
    "CorsConfig.AccessControlAllowMethods.Items",
    "corsConfig.accessControlAllowMethods.items",
  ],
  [
    "CorsConfig.AccessControlAllowCredentials",
    "corsConfig.accessControlAllowCredentials",
  ],
  [
    "CorsConfig.AccessControlExposeHeaders.Quantity",
    "corsConfig.accessControlExposeHeaders.quantity",
  ],
  ["CorsConfig.OriginOverride", "corsConfig.originOverride"],
  [
    "SecurityHeadersConfig.XSSProtection.Override",
    "securityHeadersConfig.xSSProtection.override",
  ],
  [
    "SecurityHeadersConfig.XSSProtection.Protection",
    "securityHeadersConfig.xSSProtection.protection",
  ],
  [
    "SecurityHeadersConfig.FrameOptions.Override",
    "securityHeadersConfig.frameOptions.override",
  ],
  [
    "SecurityHeadersConfig.FrameOptions.FrameOption",
    "securityHeadersConfig.frameOptions.frameOption",
  ],
  [
    "SecurityHeadersConfig.ReferrerPolicy.Override",
    "securityHeadersConfig.referrerPolicy.override",
  ],
  [
    "SecurityHeadersConfig.ReferrerPolicy.ReferrerPolicy",
    "securityHeadersConfig.referrerPolicy.referrerPolicy",
  ],
  [
    "SecurityHeadersConfig.ContentSecurityPolicy.Override",
    "securityHeadersConfig.contentSecurityPolicy.override",
  ],
  [
    "SecurityHeadersConfig.ContentSecurityPolicy.ContentSecurityPolicy",
    "securityHeadersConfig.contentSecurityPolicy.contentSecurityPolicy",
  ],
  [
    "SecurityHeadersConfig.ContentTypeOptions.Override",
    "securityHeadersConfig.contentTypeOptions.override",
  ],
  [
    "SecurityHeadersConfig.StrictTransportSecurity.Override",
    "securityHeadersConfig.strictTransportSecurity.override",
  ],
  [
    "SecurityHeadersConfig.StrictTransportSecurity.AccessControlMaxAgeSec",
    "securityHeadersConfig.strictTransportSecurity.accessControlMaxAgeSec",
  ],
  ["ServerTimingHeadersConfig.Enabled", "serverTimingHeadersConfig.enabled"],
  ["CustomHeadersConfig.Quantity", "customHeadersConfig.quantity"],
  [
    "CustomHeadersConfig.Items.0.Header",
    "customHeadersConfig.items.1.member.header",
  ],
  [
    "CustomHeadersConfig.Items.0.Value",
    "customHeadersConfig.items.1.member.value",
  ],
  [
    "CustomHeadersConfig.Items.0.Override",
    "customHeadersConfig.items.1.member.override",
  ],
  ["RemoveHeadersConfig.Quantity", "removeHeadersConfig.quantity"],
  [
    "RemoveHeadersConfig.Items.0.Header",
    "removeHeadersConfig.items.1.member.header",
  ],
];

// `value` without the member at `path`.
function without(value: Config, path: string): Config {
  const copy = structuredClone(value) as Record<string, unknown>;
  const keys = path.split(".");
  let parent = copy as Record<string, unknown>;
  for (const key of keys.slice(0, -1)) {
    parent = parent[key] as Record<string, unknown>;
  }
  delete parent[keys.at(-1)!];
  return copy as Config;
}

const malformed = (path: string) => ({
  kind: "invalid input",
  code: "MalformedXML",
  status: 400,
  message: `1 validation error detected: Value null at 'responseHeadersPolicyConfig.${path}' failed to satisfy constraint: Member must not be null`,
});

test("the SDK sends a config without a member that the API model marks as required, and CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse it with MalformedXML, naming the member, and change nothing", async () => {
  // The config that the test's update sends, which differs from the policy's.
  const created = await create(complete(), { exact: true });
  const { Id } = created.ResponseHeadersPolicy;
  const before = await readConfig(Id);
  const change = {
    ...complete(),
    Name: before.Name,
    Comment: "changed",
  };
  const custom = async () =>
    (
      await cloudfront.listResponseHeadersPolicies({ Type: "custom" })
    ).ResponseHeadersPolicyList.Items!.map(
      (i) => i.ResponseHeadersPolicy.ResponseHeadersPolicyConfig.Name,
    );
  const sentToCreate: string[] = [];
  for (const [member, path] of required) {
    const sent = without(complete(), member);
    if (sent.Name) sentToCreate.push(sent.Name);
    expectError(
      await failure(
        cloudfront.createResponseHeadersPolicy({
          ResponseHeadersPolicyConfig: sent,
        }),
      ),
      AwsInvalidInputError,
      malformed(path),
    );
    expectError(
      await failure(
        cloudfront.updateResponseHeadersPolicy({
          Id,
          IfMatch: created.ETag,
          ResponseHeadersPolicyConfig: without(change, member),
        }),
      ),
      AwsInvalidInputError,
      malformed(path),
    );
    await sleep(200);
  }
  const after = await cloudfront.getResponseHeadersPolicyConfig({ Id });
  expect(after.ResponseHeadersPolicyConfig).toEqual(before);
  expect(after.ETag).toBe(created.ETag);
  const names = await custom();
  for (const sent of sentToCreate) expect(names).not.toContain(sent);
});

test("a SecurityHeadersConfig without any security header is accepted, and the reads return each header as an empty object", async () => {
  const created = await create(
    { Name: name("rhp"), SecurityHeadersConfig: {} },
    { exact: true },
  );
  expect(
    (await readConfig(created.ResponseHeadersPolicy.Id)).SecurityHeadersConfig,
  ).toEqual({
    XSSProtection: {},
    FrameOptions: {},
    ReferrerPolicy: {},
    ContentSecurityPolicy: {},
    ContentTypeOptions: {},
    StrictTransportSecurity: {},
  });
});
