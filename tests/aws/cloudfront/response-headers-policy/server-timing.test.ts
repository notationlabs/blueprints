import { test } from "vitest";
import { AwsInvalidInputError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { subject } from "./refusals.ts";

const { refused, accepted } = subject();

const rate = (SamplingRate?: number) => ({
  ServerTimingHeadersConfig: { Enabled: true, SamplingRate },
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse a SamplingRate of 101 or -1 with MalformedXML, and the policy is unchanged", async () => {
  await refused(rate(101), AwsInvalidInputError, {
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message:
      "1 validation error detected: Value '101.0' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value less than or equal to 100.0",
  });
  await refused(rate(-1), AwsInvalidInputError, {
    kind: "invalid input",
    code: "MalformedXML",
    status: 400,
    message:
      "1 validation error detected: Value '-1.0' at 'responseHeadersPolicyConfig.serverTimingHeadersConfig.samplingRate' failed to satisfy constraint: Member must have value greater than or equal to 0.0",
  });
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a SamplingRate of 0 and of 100", async () => {
  await accepted(rate(0));
  await accepted(rate(100));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy accept a SamplingRate with five decimal places and keep four, dropping the fifth", async () => {
  await accepted(rate(12.34567), rate(12.3456));
});

test("CreateResponseHeadersPolicy and UpdateResponseHeadersPolicy refuse Enabled true without SamplingRate with InvalidArgument, and the policy is unchanged", async () => {
  await refused(
    { ServerTimingHeadersConfig: { Enabled: true } },
    AwsInvalidInputError,
    {
      kind: "invalid input",
      code: "InvalidArgument",
      status: 400,
      // The message has three spaces before "is".
      message: "The parameter STH Sampling Rate   is required.",
    },
  );
});
