import { expect, test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { refusals, withOrigin } from "./create-refusals.ts";
import {
  cloudfront,
  distributions,
  minimalConfig,
  withoutMetadata,
} from "./helpers.ts";

const refuse = refusals();
const create = distributions();

const PATH =
  "The parameter originPath contains one or more parameters that are not valid.";
const PORT = "The parameter origin port is not within allowed range.";
const READ =
  "Your request of setting originReadTimeout is not within the valid range.";
const ATTEMPTS =
  "The parameter Origin connection attempts  out of range: [1,3].";
const TIMEOUT =
  "The parameter Origin connection timeout  out of range: [1,10].";
const ERROR_CODE = "The parameter ErrorCode is invalid.";

type Case = {
  label: string;
  config: unknown;
  code: string;
  message: string;
};

test.each([
  {
    label: "a Comment of 129 characters",
    config: { ...minimalConfig(), Comment: "x".repeat(129) },
    code: "InvalidArgument",
    message: "The parameter Comment is too big.",
  },
  {
    label: "an origin DomainName with spaces",
    config: withOrigin({ DomainName: "not a domain" }),
    code: "InvalidArgument",
    message: "The parameter origin name must be a domain name.",
  },
  {
    label: "an OriginPath without a leading /",
    config: withOrigin({ OriginPath: "foo" }),
    code: "InvalidArgument",
    message: PATH,
  },
  {
    label: "an OriginPath with a trailing /",
    config: withOrigin({ OriginPath: "/foo/" }),
    code: "InvalidArgument",
    message: PATH,
  },
  {
    label: "HTTPPort 0",
    config: withOrigin({}, { HTTPPort: 0 }),
    code: "InvalidArgument",
    message: PORT,
  },
  {
    label: "HTTPPort 65536",
    config: withOrigin({}, { HTTPPort: 65536 }),
    code: "InvalidArgument",
    message: PORT,
  },
  {
    label: "OriginReadTimeout 0",
    config: withOrigin({}, { OriginReadTimeout: 0 }),
    code: "InvalidOriginReadTimeout",
    message: READ,
  },
  {
    label: "OriginReadTimeout 181",
    config: withOrigin({}, { OriginReadTimeout: 181 }),
    code: "InvalidOriginReadTimeout",
    message: READ,
  },
  {
    label: "OriginKeepaliveTimeout 0",
    config: withOrigin({}, { OriginKeepaliveTimeout: 0 }),
    code: "InvalidOriginKeepaliveTimeout",
    message:
      "Your request of setting originKeepaliveTimeout is not within the valid range.",
  },
  {
    label: "OriginKeepaliveTimeout 1000",
    config: withOrigin({}, { OriginKeepaliveTimeout: 1000 }),
    code: "InvalidOriginKeepaliveTimeout",
    message:
      "Your request of setting originKeepaliveTimeout is not within the valid range.",
  },
  {
    label: "ConnectionAttempts 0",
    config: withOrigin({ ConnectionAttempts: 0 }),
    code: "InvalidArgument",
    message: ATTEMPTS,
  },
  {
    label: "ConnectionAttempts 4",
    config: withOrigin({ ConnectionAttempts: 4 }),
    code: "InvalidArgument",
    message: ATTEMPTS,
  },
  {
    label: "ConnectionTimeout 0",
    config: withOrigin({ ConnectionTimeout: 0 }),
    code: "InvalidArgument",
    message: TIMEOUT,
  },
  {
    label: "ConnectionTimeout 11",
    config: withOrigin({ ConnectionTimeout: 11 }),
    code: "InvalidArgument",
    message: TIMEOUT,
  },
  {
    label: "an OriginShieldRegion that doesn't match the API's region pattern",
    config: withOrigin({
      OriginShield: { Enabled: true, OriginShieldRegion: "mars-1" },
    }),
    code: "MalformedXML",
    message:
      "1 validation error detected: Value 'mars-1' at 'distributionConfig.origins.items.1.member.originShield.originShieldRegion' failed to satisfy constraint: Member must satisfy regular expression pattern: ([a-z]+-){2,3}\\d+",
  },
  {
    label: "an OriginShieldRegion that matches the pattern but names no region",
    config: withOrigin({
      OriginShield: { Enabled: true, OriginShieldRegion: "xx-nowhere-9" },
    }),
    code: "InvalidArgument",
    // The message has two spaces before "does".
    message: "The parameter region xx-nowhere-9  does not exist!.",
  },
  {
    label: "a GeoRestriction location ZZ",
    config: {
      ...minimalConfig(),
      Restrictions: {
        GeoRestriction: {
          RestrictionType: "whitelist",
          Quantity: 1,
          Items: ["ZZ"],
        },
      },
    },
    code: "InvalidLocationCode",
    message: "Your request contains one or more invalid location codes.",
  },
  {
    label: "a CustomErrorResponse for ErrorCode 200",
    config: {
      ...minimalConfig(),
      CustomErrorResponses: { Quantity: 1, Items: [{ ErrorCode: 200 }] },
    },
    code: "InvalidArgument",
    message: ERROR_CODE,
  },
  {
    label: "a CustomErrorResponse for ErrorCode 402",
    config: {
      ...minimalConfig(),
      CustomErrorResponses: { Quantity: 1, Items: [{ ErrorCode: 402 }] },
    },
    code: "InvalidArgument",
    message: ERROR_CODE,
  },
  {
    label: "PriceClass PriceClass_42",
    config: { ...minimalConfig(), PriceClass: "PriceClass_42" },
    code: "MalformedXML",
    message:
      "1 validation error detected: Value 'PriceClass_42' at 'distributionConfig.priceClass' failed to satisfy constraint: Member must satisfy enum value set: [PriceClass_100, PriceClass_200, PriceClass_All, None]",
  },
  {
    label: "HttpVersion http9",
    config: { ...minimalConfig(), HttpVersion: "http9" },
    code: "MalformedXML",
    message:
      "1 validation error detected: Value 'http9' at 'distributionConfig.httpVersion' failed to satisfy constraint: Member must satisfy enum value set: [http2and3, http2, http3, http1.1]",
  },
] satisfies Case[])(
  "CreateDistribution with $label answers $code 400",
  async ({ config, code, message }) => {
    const error = await refuse(config);

    expectError(error, AwsInvalidInputError, { code, status: 400 });
    expect(error.message).toBe(message);
  },
);

test(
  "a Comment of 128 characters, a DefaultRootObject that starts with / and OriginKeepaliveTimeout 181 are accepted and read back as sent",
  { timeout: 120_000 },
  async () => {
    const comment = `bp-test ${"x".repeat(120)}`;
    const config = withOrigin({}, { OriginKeepaliveTimeout: 181 });
    const created = await create({
      ...config,
      Comment: comment,
      DefaultRootObject: "/index.html",
    } as never);
    const Id = created.Distribution!.Id;
    const { DistributionConfig } = withoutMetadata(
      await cloudfront.getDistributionConfig({ Id }),
    );

    expect(DistributionConfig!.Comment).toBe(comment);
    expect(DistributionConfig!.DefaultRootObject).toBe("/index.html");
    expect(
      DistributionConfig!.Origins.Items![0]!.CustomOriginConfig!
        .OriginKeepaliveTimeout,
    ).toBe(181);
  },
);
