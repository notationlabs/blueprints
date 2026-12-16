import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  patiently,
  refusal,
  stagingPair,
  waitDeployed,
  weightConfig,
} from "./helpers.ts";

const pair = stagingPair();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MISSING = "00000000-0000-0000-0000-000000000000";

const noSuchPolicy = {
  code: "NoSuchContinuousDeploymentPolicy",
  status: 404,
  message: "The specified continuous deployment policy does not exist.",
};

test(
  "CreateContinuousDeploymentPolicy with SingleWeight answers the config as sent with a UUID Id, an ETag, a LastModifiedTime and a Location, and Get, GetConfig and List answer the same; Delete fails with PreconditionFailed while the staging distribution is InProgress",
  { timeout: 1_800_000 },
  async () => {
    const config = weightConfig(pair.staging.DomainName, {
      Type: "SingleWeight",
      SingleWeightConfig: { Weight: 0.15 },
    });
    const before = Date.now();
    const created = await patiently(() =>
      cloudfront.createContinuousDeploymentPolicy({
        ContinuousDeploymentPolicyConfig: config,
      }),
    );
    const Id = created.ContinuousDeploymentPolicy.Id;
    pair.trackPolicy(Id);
    expect(Id).toMatch(UUID);
    expect(created.ETag).toMatch(/^E[0-9A-Z]{12,13}$/);
    expect(created.Location).toBe(
      `https://cloudfront.amazonaws.com/2020-05-31/continuous-deployment-policy/${Id}`,
    );
    expect(created.ContinuousDeploymentPolicy.LastModifiedTime).toBeInstanceOf(
      Date,
    );
    expect(
      created.ContinuousDeploymentPolicy.LastModifiedTime.getTime(),
    ).toBeGreaterThan(before - 60_000);
    // The answer has no SessionStickinessConfig, no SingleHeaderConfig and no
    // other default.
    expect(
      created.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
    ).toStrictEqual(config);

    const got = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicy({ Id }),
    );
    expect(got.ETag).toBe(created.ETag);
    expect(got.ContinuousDeploymentPolicy).toStrictEqual(
      created.ContinuousDeploymentPolicy,
    );
    const gotConfig = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicyConfig({ Id }),
    );
    expect(gotConfig.ETag).toBe(created.ETag);
    expect(gotConfig.ContinuousDeploymentPolicyConfig).toStrictEqual(config);
    const list = await patiently(() =>
      cloudfront.listContinuousDeploymentPolicies({}),
    );
    const item = list.ContinuousDeploymentPolicyList.Items?.find(
      (i) => i.ContinuousDeploymentPolicy.Id === Id,
    );
    // A list item has no ETag.
    expect(item).toStrictEqual({
      ContinuousDeploymentPolicy: created.ContinuousDeploymentPolicy,
    });

    const status = await cloudfront.getDistribution({ Id: pair.staging.Id });
    expect(status.Distribution.Status).toBe("InProgress");
    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id,
          IfMatch: created.ETag,
        }),
      ),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because the recent changes made to the staging distribution are not fully deployed to the edge locations. Please try again.",
      },
    );

    await waitDeployed(pair.staging.Id);
    await patiently(() =>
      cloudfront.deleteContinuousDeploymentPolicy({
        Id,
        IfMatch: created.ETag,
      }),
    );
    expectError(
      await refusal(() => cloudfront.getContinuousDeploymentPolicy({ Id })),
      AwsNotFoundError,
      noSuchPolicy,
    );
  },
);

test(
  "CreateContinuousDeploymentPolicy keeps a SessionStickinessConfig and a SingleHeader config as sent",
  { timeout: 1_800_000 },
  async () => {
    await waitDeployed(pair.staging.Id);
    for (const traffic of [
      {
        Type: "SingleWeight",
        SingleWeightConfig: {
          Weight: 0.05,
          SessionStickinessConfig: { IdleTTL: 300, MaximumTTL: 600 },
        },
      },
      {
        Type: "SingleHeader",
        SingleHeaderConfig: { Header: "aws-cf-cd-test", Value: "on" },
      },
    ] as const) {
      const config = weightConfig(pair.staging.DomainName, traffic);
      const created = await patiently(() =>
        cloudfront.createContinuousDeploymentPolicy({
          ContinuousDeploymentPolicyConfig: config,
        }),
      );
      const Id = created.ContinuousDeploymentPolicy.Id;
      pair.trackPolicy(Id);
      expect(
        created.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
      ).toStrictEqual(config);
      const got = await patiently(() =>
        cloudfront.getContinuousDeploymentPolicyConfig({ Id }),
      );
      expect(got.ContinuousDeploymentPolicyConfig).toStrictEqual(config);
      await patiently(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id,
          IfMatch: created.ETag,
        }),
      );
    }
  },
);

test(
  "UpdateContinuousDeploymentPolicy needs the current ETag, replaces the whole config, and gives a new ETag and LastModifiedTime; DeleteContinuousDeploymentPolicy needs the current ETag",
  { timeout: 1_800_000 },
  async () => {
    await waitDeployed(pair.staging.Id);
    const created = await patiently(() =>
      cloudfront.createContinuousDeploymentPolicy({
        ContinuousDeploymentPolicyConfig: weightConfig(
          pair.staging.DomainName,
          {
            Type: "SingleWeight",
            SingleWeightConfig: {
              Weight: 0.1,
              SessionStickinessConfig: { IdleTTL: 300, MaximumTTL: 600 },
            },
          },
        ),
      }),
    );
    const Id = created.ContinuousDeploymentPolicy.Id;
    pair.trackPolicy(Id);
    const plain = weightConfig(pair.staging.DomainName, {
      Type: "SingleWeight",
      SingleWeightConfig: { Weight: 0.05 },
    });

    expectError(
      await refusal(() =>
        cloudfront.updateContinuousDeploymentPolicy({
          Id,
          ContinuousDeploymentPolicyConfig: plain,
        } as never),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      },
    );
    // A value that isn't an ETag that CloudFront made.
    expectError(
      await refusal(() =>
        cloudfront.updateContinuousDeploymentPolicy({
          Id,
          IfMatch: "EXXXXXXXXXXXX",
          ContinuousDeploymentPolicyConfig: plain,
        }),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      },
    );

    // Omitting SessionStickinessConfig removes it.
    const updated = await patiently(() =>
      cloudfront.updateContinuousDeploymentPolicy({
        Id,
        IfMatch: created.ETag,
        ContinuousDeploymentPolicyConfig: plain,
      }),
    );
    expect(updated.ContinuousDeploymentPolicy.Id).toBe(Id);
    expect(updated.ETag).not.toBe(created.ETag);
    expect(
      updated.ContinuousDeploymentPolicy.LastModifiedTime.getTime(),
    ).toBeGreaterThan(
      created.ContinuousDeploymentPolicy.LastModifiedTime.getTime(),
    );
    expect(
      updated.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
    ).toStrictEqual(plain);

    // The ETag before the update is stale.
    expectError(
      await refusal(() =>
        cloudfront.updateContinuousDeploymentPolicy({
          Id,
          IfMatch: created.ETag,
          ContinuousDeploymentPolicyConfig: plain,
        }),
      ),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because it didn't meet the preconditions for this operation.",
      },
    );

    // Changing Type to SingleHeader removes SingleWeightConfig.
    const header = {
      ...weightConfig(pair.staging.DomainName, {
        Type: "SingleHeader",
        SingleHeaderConfig: { Header: "aws-cf-cd-test", Value: "on" },
      }),
      Enabled: true,
    };
    const switched = await patiently(() =>
      cloudfront.updateContinuousDeploymentPolicy({
        Id,
        IfMatch: updated.ETag,
        ContinuousDeploymentPolicyConfig: header,
      }),
    );
    expect(
      switched.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
    ).toStrictEqual(header);
    const got = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicyConfig({ Id }),
    );
    expect(got.ETag).toBe(switched.ETag);
    expect(got.ContinuousDeploymentPolicyConfig).toStrictEqual(header);

    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({ Id } as never),
      ),
      AwsInvalidInputError,
      {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      },
    );
    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id,
          IfMatch: updated.ETag,
        }),
      ),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because it didn't meet the preconditions for this operation.",
      },
    );
    await patiently(() =>
      cloudfront.deleteContinuousDeploymentPolicy({
        Id,
        IfMatch: switched.ETag,
      }),
    );
  },
);

test("every call on a policy ID that doesn't exist answers NoSuchContinuousDeploymentPolicy 404", async () => {
  const config = weightConfig(pair.staging.DomainName);
  for (const Id of [MISSING, "not-a-policy-id"]) {
    expectError(
      await refusal(() => cloudfront.getContinuousDeploymentPolicy({ Id })),
      AwsNotFoundError,
      noSuchPolicy,
    );
    expectError(
      await refusal(() =>
        cloudfront.getContinuousDeploymentPolicyConfig({ Id }),
      ),
      AwsNotFoundError,
      noSuchPolicy,
    );
    expectError(
      await refusal(() =>
        cloudfront.updateContinuousDeploymentPolicy({
          Id,
          IfMatch: "E23ZP02F085DFQ",
          ContinuousDeploymentPolicyConfig: config,
        }),
      ),
      AwsNotFoundError,
      noSuchPolicy,
    );
    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id,
          IfMatch: "E23ZP02F085DFQ",
        }),
      ),
      AwsNotFoundError,
      noSuchPolicy,
    );
  }
});
