import { beforeAll, describe, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  enableDistribution,
  patiently,
  type PolicyConfig,
  refusal,
  stagingPair,
  type TrafficConfig,
  weightConfig,
} from "./helpers.ts";

// The staging distribution starts disabled, and the second describe enables
// it.
const pair = stagingPair({ enabled: false });

const invalid = (message: string) => ({
  code: "InvalidArgument",
  status: 400,
  message,
});

/** The error of CreateContinuousDeploymentPolicy with `config`. */
const createFails = (config: PolicyConfig) =>
  refusal(async () => {
    const created = await cloudfront.createContinuousDeploymentPolicy({
      ContinuousDeploymentPolicyConfig: config,
    });
    pair.trackPolicy(created.ContinuousDeploymentPolicy.Id);
  });

/** Creates a policy with `config`, checks the answer and deletes it. */
async function accepted(config: PolicyConfig) {
  const created = await patiently(() =>
    cloudfront.createContinuousDeploymentPolicy({
      ContinuousDeploymentPolicyConfig: config,
    }),
  );
  pair.trackPolicy(created.ContinuousDeploymentPolicy.Id);
  expect(
    created.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
  ).toStrictEqual(config);
  await patiently(() =>
    cloudfront.deleteContinuousDeploymentPolicy({
      Id: created.ContinuousDeploymentPolicy.Id,
      IfMatch: created.ETag,
    }),
  );
}

const traffic = (t: TrafficConfig) => weightConfig(pair.staging.DomainName, t);
const weight = (Weight: number) =>
  traffic({ Type: "SingleWeight", SingleWeightConfig: { Weight } });
const sticky = (IdleTTL: number, MaximumTTL: number) =>
  traffic({
    Type: "SingleWeight",
    SingleWeightConfig: {
      Weight: 0.1,
      SessionStickinessConfig: { IdleTTL, MaximumTTL },
    },
  });
const header = (Header: string, Value = "on") =>
  traffic({ Type: "SingleHeader", SingleHeaderConfig: { Header, Value } });
const names = (Items: string[], Quantity = Items.length): PolicyConfig => ({
  ...weight(0.1),
  StagingDistributionDnsNames: { Quantity, Items },
});

describe("a disabled staging distribution", () => {
  test("a policy can't name a staging distribution that is disabled: InvalidArgument 'Staging distributions contains disabled distributions'", async () => {
    expectError(
      await createFails(weight(0.1)),
      AwsInvalidInputError,
      invalid(
        "The parameter Staging distributions contains disabled distributions.",
      ),
    );
  });
});

describe("an enabled staging distribution", () => {
  beforeAll(async () => {
    await enableDistribution(pair.staging.Id);
  }, 1_800_000);

  test("Weight takes 0 to 0.15 with at most 2 decimal places", async () => {
    await accepted(weight(0));
    await accepted(weight(0.15));
    await accepted(weight(0.01));
    expectError(
      await createFails(weight(0.16)),
      AwsInvalidInputError,
      invalid("The parameter Weight is higher than the maximum allowed value."),
    );
    expectError(
      await createFails(weight(-0.01)),
      AwsInvalidInputError,
      invalid("The parameter Weight is lower than the minimum allowed value."),
    );
    for (const w of [0.151, 0.001, 0.0001]) {
      expectError(
        await createFails(weight(w)),
        AwsInvalidInputError,
        invalid(
          "The parameter Weight must have less or equal to 2 decimal places.",
        ),
      );
    }
  });

  test("IdleTTL and MaximumTTL take 300 to 3600, and MaximumTTL can't be lower than IdleTTL", async () => {
    await accepted(sticky(300, 300));
    await accepted(sticky(3600, 3600));
    await accepted(sticky(300, 3600));
    expectError(
      await createFails(sticky(299, 600)),
      AwsInvalidInputError,
      invalid(
        "The parameter Idle TTL is lower than the minimum allowed value.",
      ),
    );
    expectError(
      await createFails(sticky(300, 299)),
      AwsInvalidInputError,
      invalid(
        "The parameter Maximum TTL is lower than the minimum allowed value.",
      ),
    );
    expectError(
      await createFails(sticky(3601, 3601)),
      AwsInvalidInputError,
      invalid(
        "The parameter Idle TTL is higher than the maximum allowed value.",
      ),
    );
    expectError(
      await createFails(sticky(300, 3601)),
      AwsInvalidInputError,
      invalid(
        "The parameter Maximum TTL is higher than the maximum allowed value.",
      ),
    );
    expectError(
      await createFails(sticky(600, 300)),
      AwsInvalidInputError,
      invalid(
        "The parameter Maximum TTL must be larger than Inactive Session TTL.",
      ),
    );
  });

  test("Header must start with aws-cf-cd- and have more after it, in lowercase, without spaces", async () => {
    await accepted(header("aws-cf-cd-a"));
    await accepted(header("aws-cf-cd-a_b.c-9"));
    for (const name of ["x-test", "aws-cf-cd-", "cf-cd-test"]) {
      expectError(
        await createFails(header(name)),
        AwsInvalidInputError,
        invalid(`The parameter Header contains ${name} that is not allowed.`),
      );
    }
    expectError(
      await createFails(header("AWS-CF-CD-Test")),
      AwsInvalidInputError,
      invalid(
        "The parameter Header contains AWS-CF-CD-Test that contains uppercase characters.",
      ),
    );
    expectError(
      await createFails(header("aws-cf-cd-a b")),
      AwsInvalidInputError,
      invalid(
        "The parameter Header contains aws-cf-cd-a b that has illegal characters.",
      ),
    );
    const long = `aws-cf-cd-${"a".repeat(300)}`;
    expectError(
      await createFails(header(long)),
      AwsInvalidInputError,
      invalid(`The parameter Header contains ${long} that is too big.`),
    );
  });

  test("Value can't be empty or have non-ASCII characters, and takes spaces and 300 characters", async () => {
    await accepted(header("aws-cf-cd-test", "a b"));
    await accepted(header("aws-cf-cd-test", "x".repeat(300)));
    await accepted(header("aws-cf-cd-test", "A-Z_9.~"));
    expectError(
      await createFails(header("aws-cf-cd-test", "")),
      AwsInvalidInputError,
      invalid("The parameter Value is null or empty."),
    );
    expectError(
      await createFails(header("aws-cf-cd-test", "über")),
      AwsInvalidInputError,
      invalid("The parameter Value contains über that has illegal characters."),
    );
  });

  test("TrafficConfig's Type must have its config, and only that config", async () => {
    expectError(
      await createFails(
        traffic({
          Type: "SingleWeight",
          SingleHeaderConfig: { Header: "aws-cf-cd-t", Value: "v" },
        } as never),
      ),
      AwsInvalidInputError,
      invalid("The parameter Weight is null or empty."),
    );
    expectError(
      await createFails(
        traffic({
          Type: "SingleHeader",
          SingleWeightConfig: { Weight: 0.1 },
        } as never),
      ),
      AwsInvalidInputError,
      invalid("The parameter Header is null or empty."),
    );
    expectError(
      await createFails(
        traffic({
          Type: "SingleWeight",
          SingleWeightConfig: { Weight: 0.1 },
          SingleHeaderConfig: { Header: "aws-cf-cd-t", Value: "v" },
        } as never),
      ),
      AwsInvalidInputError,
      invalid(
        "The parameter Continuous Deployment Policy Config can only have one type of policy config attached.",
      ),
    );
    const bogus = await createFails(
      traffic({
        Type: "Bogus" as never,
        SingleWeightConfig: { Weight: 0.1 },
      }),
    );
    expectError(bogus, AwsInvalidInputError, {
      code: "MalformedXML",
      status: 400,
    });
    expect(bogus.message).toBe(
      "1 validation error detected: Value 'Bogus' at 'continuousDeploymentPolicyConfig.trafficConfig.type' failed to satisfy constraint: Member must satisfy enum value set: [SingleWeight, SingleHeader]",
    );
  });

  test("StagingDistributionDnsNames must name exactly one enabled staging distribution by its CloudFront domain name", async () => {
    expectError(
      await createFails(names([])),
      AwsInvalidInputError,
      invalid("The parameter StagingDistributionDnsNames is null or empty."),
    );
    expectError(
      await createFails(
        names([pair.staging.DomainName, pair.primary.DomainName]),
      ),
      AwsInvalidInputError,
      invalid(
        "The parameter StagingDistributionDnsNames contains more than one staging distribution.",
      ),
    );
    expectError(
      await createFails(
        names([pair.staging.DomainName, pair.staging.DomainName]),
      ),
      AwsInvalidInputError,
      invalid(
        "The parameter StagingDistributionDnsNames contains more than one staging distribution.",
      ),
    );
    // A domain name of CloudFront's form that no distribution has.
    for (const domain of [
      "d111111abcdef8.cloudfront.net",
      pair.staging.DomainName.toUpperCase(),
      "example.com",
    ]) {
      expectError(
        await createFails(names([domain])),
        AwsInvalidInputError,
        invalid(
          "The parameter StagingDistributionDnsNames is not a default CloudFront domain name.",
        ),
      );
    }
    expectError(
      await createFails(names([pair.primary.DomainName])),
      AwsInvalidInputError,
      invalid(
        "The parameter Staging distributions contains invalid staging distributions.",
      ),
    );
    expectError(
      await createFails(names([pair.staging.DomainName], 2)),
      AwsInvalidInputError,
      {
        code: "InconsistentQuantities",
        status: 400,
        message:
          "The specified quantity of StagingDistributionDnsNames (2) does not match the actual quantity supplied (1).",
      },
    );
  });

  test("a second policy can't name a staging distribution that a policy names: StagingDistributionInUse 409", async () => {
    const first = await patiently(() =>
      cloudfront.createContinuousDeploymentPolicy({
        ContinuousDeploymentPolicyConfig: weight(0.1),
      }),
    );
    pair.trackPolicy(first.ContinuousDeploymentPolicy.Id);
    expectError(
      await createFails(header("aws-cf-cd-test")),
      AwsPreconditionError,
      {
        code: "StagingDistributionInUse",
        status: 409,
        message:
          "One or more staging distributions are associated with another continuous deployment policy in your account.",
      },
    );
    await patiently(() =>
      cloudfront.deleteContinuousDeploymentPolicy({
        Id: first.ContinuousDeploymentPolicy.Id,
        IfMatch: first.ETag,
      }),
    );
  });
});
