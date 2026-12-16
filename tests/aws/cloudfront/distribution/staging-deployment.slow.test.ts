import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
  AwsUnavailableError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  changeDistribution,
  patiently,
  refusal,
  stagingPair,
  weightConfig,
} from "../continuous-deployment-policy/helpers.ts";
import { cloudfront, minimalConfig, waitDeployed } from "./helpers.ts";

const pair = stagingPair();
let policyId = "";

beforeAll(async () => {
  const created = await patiently(() =>
    cloudfront.createContinuousDeploymentPolicy({
      ContinuousDeploymentPolicyConfig: {
        ...weightConfig(pair.staging.DomainName, {
          Type: "SingleHeader",
          SingleHeaderConfig: { Header: "aws-cf-cd-test", Value: "on" },
        }),
        Enabled: true,
      },
    }),
  );
  policyId = created.ContinuousDeploymentPolicy.Id;
  pair.trackPolicy(policyId);
});

const stagingInUse = {
  code: "StagingDistributionInUse",
  status: 409,
  message:
    "The specified staging distribution is currently used by a continuous deployment policy. Please update the policy before deleting.",
};

test("CreateContinuousDeploymentPolicy associates the staging distribution, and UpdateDistribution refuses a different policy ID on staging or a missing policy ID on the primary", async () => {
  const { DistributionConfig } = await patiently(() =>
    cloudfront.getDistributionConfig({ Id: pair.staging.Id }),
  );
  expect(DistributionConfig.ContinuousDeploymentPolicyId).toBe(policyId);
  expectError(
    await refusal(() =>
      changeDistribution(pair.staging.Id, (c) => ({
        ...c,
        ContinuousDeploymentPolicyId: "",
      })),
    ),
    AwsPreconditionError,
    {
      code: "IllegalUpdate",
      status: 400,
      message:
        "The continuous deployment policy id cannot be changed for a staging distribution.",
    },
  );
  const missing = await refusal(() =>
    changeDistribution(pair.primary.Id, (c) => ({
      ...c,
      ContinuousDeploymentPolicyId: randomUUID(),
    })),
  );
  expectError(missing, AwsUnavailableError, {
    code: "ServiceUnavailable",
    status: 503,
    message: "CloudFront encountered an internal error. Please try again.",
  });
});

test(
  "UpdateDistribution attaches a policy to a disabled primary; while it is attached, the policy can't be deleted, its staging distribution can't be disabled or deleted, and PriceClass can't change on either distribution",
  { timeout: 1_800_000 },
  async () => {
    const attached = await changeDistribution(pair.primary.Id, (c) => ({
      ...c,
      ContinuousDeploymentPolicyId: policyId,
    }));
    expect(
      attached.Distribution.DistributionConfig.ContinuousDeploymentPolicyId,
    ).toBe(policyId);
    expect(attached.Distribution.DistributionConfig.Enabled).toBe(false);
    const got = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.primary.Id }),
    );
    expect(got.DistributionConfig.ContinuousDeploymentPolicyId).toBe(policyId);

    const stagingConfig = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.staging.Id }),
    );
    expect(stagingConfig.DistributionConfig.ContinuousDeploymentPolicyId).toBe(
      policyId,
    );
    const policy = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicy({ Id: policyId }),
    );
    const status = await cloudfront.getDistribution({ Id: pair.primary.Id });
    console.log("primary status after attaching", status.Distribution.Status);
    expect(status.Distribution.Status).toBe("InProgress");
    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id: policyId,
          IfMatch: policy.ETag,
        }),
      ),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because the recent changes made to the primary distribution are not fully deployed to the edge locations. Please try again.",
      },
    );
    const start = Date.now();
    await waitDeployed(pair.primary.Id);
    await waitDeployed(pair.staging.Id);
    console.log("deployed after", (Date.now() - start) / 1000, "s");
    expectError(
      await refusal(() =>
        cloudfront.deleteContinuousDeploymentPolicy({
          Id: policyId,
          IfMatch: policy.ETag,
        }),
      ),
      AwsPreconditionError,
      {
        code: "ContinuousDeploymentPolicyInUse",
        status: 409,
        message:
          "The specified continuous deployment policy is currently associated with a distribution.",
      },
    );

    expectError(
      await refusal(() =>
        changeDistribution(pair.staging.Id, (c) => ({ ...c, Enabled: false })),
      ),
      AwsPreconditionError,
      stagingInUse,
    );
    const staging = await patiently(() =>
      cloudfront.getDistribution({ Id: pair.staging.Id }),
    );
    expectError(
      await refusal(() =>
        cloudfront.deleteDistribution({
          Id: pair.staging.Id,
          IfMatch: staging.ETag,
        }),
      ),
      AwsPreconditionError,
      {
        code: "DistributionNotDisabled",
        status: 409,
        message:
          "The distribution you are trying to delete has not been disabled.",
      },
    );

    for (const Id of [pair.primary.Id, pair.staging.Id]) {
      expectError(
        await refusal(() =>
          changeDistribution(Id, (c) => ({
            ...c,
            PriceClass: "PriceClass_100",
          })),
        ),
        AwsPreconditionError,
        {
          code: "IllegalUpdate",
          status: 400,
          message:
            "One or more fields updated are not supported for continuous deployment. The fields are [priceClass].",
        },
      );
    }
  },
);

test("UpdateDistribution refuses to attach a policy already attached to another primary", async () => {
  const other = await patiently(() =>
    cloudfront.createDistribution({ DistributionConfig: minimalConfig() }),
  );
  pair.trackDistribution(other.Distribution.Id);
  expectError(
    await refusal(() =>
      changeDistribution(other.Distribution.Id, (c) => ({
        ...c,
        ContinuousDeploymentPolicyId: policyId,
      })),
    ),
    AwsPreconditionError,
    {
      code: "ContinuousDeploymentPolicyInUse",
      status: 409,
      message:
        "The specified continuous deployment policy is currently associated with a distribution.",
    },
  );
});

test(
  "UpdateDistributionWithStagingConfig takes the primary's and the staging distribution's ETags, in that order, once both are deployed; it copies the staging config to the primary but keeps the primary's CallerReference, Comment, Enabled, Staging and ContinuousDeploymentPolicyId, leaves the staging distribution as it was and disables the policy",
  { timeout: 1_800_000 },
  async () => {
    // CloudFront can give different distributions the same ETag at the same
    // revision. Put the staging distribution several revisions ahead so that
    // reversing the two ETags changes the request.
    for (const DefaultRootObject of [
      "draft-a.html",
      "draft-b.html",
      "draft-c.html",
    ]) {
      await changeDistribution(pair.staging.Id, (c) => ({
        ...c,
        DefaultRootObject,
      }));
    }
    const before = await changeDistribution(pair.staging.Id, (c) => ({
      ...c,
      Comment: "bp-test staging comment",
      DefaultRootObject: "index.html",
    }));
    const stagingConfig = before.Distribution.DistributionConfig;
    const primaryBefore = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.primary.Id }),
    );
    const promote = (IfMatch?: string) =>
      cloudfront.updateDistributionWithStagingConfig({
        Id: pair.primary.Id,
        StagingDistributionId: pair.staging.Id,
        ...(IfMatch === undefined ? {} : { IfMatch }),
      } as never);

    expectError(await refusal(() => promote()), AwsInvalidInputError, {
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    });
    for (const one of [primaryBefore.ETag, before.ETag]) {
      expectError(await refusal(() => promote(one)), AwsInvalidInputError, {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match header does not contain the correct number of etags.",
      });
    }
    expect(before.ETag).not.toBe(primaryBefore.ETag);
    expectError(
      await refusal(() => promote(`${before.ETag},${primaryBefore.ETag}`)),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because it didn't meet the preconditions in one or more request-header fields.",
      },
    );
    expectError(
      await refusal(() => promote(`${primaryBefore.ETag},${before.ETag}`)),
      AwsPreconditionError,
      {
        code: "PreconditionFailed",
        status: 412,
        message:
          "The request failed because the recent changes made to the staging distribution are not fully deployed to the edge locations. Please try again.",
      },
    );

    await waitDeployed(pair.primary.Id);
    await waitDeployed(pair.staging.Id);
    const policyBefore = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicy({ Id: policyId }),
    );
    expect(
      policyBefore.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig
        .Enabled,
    ).toBe(true);

    const promoted = await patiently(() =>
      promote(`${primaryBefore.ETag},${before.ETag}`),
    );
    expect(promoted.Distribution.Status).toBe("InProgress");
    const primaryConfig = primaryBefore.DistributionConfig;
    const expected = {
      ...stagingConfig,
      CallerReference: primaryConfig.CallerReference,
      Comment: primaryConfig.Comment,
      Enabled: primaryConfig.Enabled,
      Staging: false,
      ContinuousDeploymentPolicyId: policyId,
    };
    expect(promoted.Distribution.DistributionConfig).toStrictEqual(expected);
    const primaryAfter = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.primary.Id }),
    );
    console.log("promotion ETags", {
      response: promoted.ETag,
      staging: before.ETag,
      primary: primaryAfter.ETag,
    });
    expect(primaryAfter.ETag).not.toBe(promoted.ETag);
    expect(primaryAfter.DistributionConfig).toStrictEqual(expected);

    const stagingAfter = await patiently(() =>
      cloudfront.getDistributionConfig({ Id: pair.staging.Id }),
    );
    expect(stagingAfter.ETag).toBe(before.ETag);
    expect(stagingAfter.DistributionConfig).toStrictEqual(stagingConfig);

    const policyAfter = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicy({ Id: policyId }),
    );
    expect(policyAfter.ETag).not.toBe(policyBefore.ETag);
    expect(
      policyAfter.ContinuousDeploymentPolicy.ContinuousDeploymentPolicyConfig,
    ).toStrictEqual({
      ...policyBefore.ContinuousDeploymentPolicy
        .ContinuousDeploymentPolicyConfig,
      Enabled: false,
    });
  },
);

test(
  "teardown: after the primary lets go of the policy, the staging distribution still can't be disabled until the policy is deleted, and the policy can be deleted while the primary is InProgress",
  { timeout: 1_800_000 },
  async () => {
    await Promise.all([
      waitDeployed(pair.primary.Id),
      waitDeployed(pair.staging.Id),
    ]);
    // Changing the default root object triggers a deployment even when the
    // policy was already disabled.
    const detached = await changeDistribution(pair.primary.Id, (c) => ({
      ...c,
      ContinuousDeploymentPolicyId: "",
      DefaultRootObject: "detached.html",
    }));
    expect(detached.Distribution.Status).toBe("InProgress");
    expectError(
      await refusal(() =>
        changeDistribution(pair.staging.Id, (c) => ({ ...c, Enabled: false })),
      ),
      AwsPreconditionError,
      stagingInUse,
    );
    const policy = await patiently(() =>
      cloudfront.getContinuousDeploymentPolicy({ Id: policyId }),
    );
    await patiently(() =>
      cloudfront.deleteContinuousDeploymentPolicy({
        Id: policyId,
        IfMatch: policy.ETag,
      }),
    );
    const disabled = await changeDistribution(pair.staging.Id, (c) => ({
      ...c,
      Enabled: false,
    }));
    expect(disabled.Distribution.DistributionConfig.Enabled).toBe(false);
  },
);
