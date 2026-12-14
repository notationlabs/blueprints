import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsNotFoundError,
  AwsPreconditionError,
  type CopyDistributionInput,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { name } from "../helpers.ts";
import {
  changeDistribution,
  patiently,
  refusal,
} from "../continuous-deployment-policy/helpers.ts";
import { cloudfront, distributions } from "./helpers.ts";

const create = distributions();

function copyFails(input: Partial<CopyDistributionInput>) {
  return refusal(async () => {
    const copy = await cloudfront.copyDistribution(input as never);
    create.track(copy.Distribution.Id);
  });
}

const noSuchDistribution = {
  code: "NoSuchDistribution",
  status: 404,
  message: "The specified distribution does not exist.",
};

test("CopyDistribution needs Staging true and the primary's current ETag, and makes a staging distribution with the primary's config, the CallerReference and Enabled that it sends, and no policy; a staging distribution can't be copied, and Staging can't be changed with UpdateDistribution", async () => {
  const primary = await patiently(() => create());
  const PrimaryDistributionId = primary.Distribution.Id;
  // A change that makes the primary's first ETag stale.
  const changed = await changeDistribution(PrimaryDistributionId, (c) => ({
    ...c,
    Comment: `${c.Comment} changed`,
  }));
  const CallerReference = name("ref");

  expectError(
    await copyFails({
      PrimaryDistributionId,
      CallerReference,
      Staging: true,
    }),
    AwsInvalidInputError,
    {
      code: "InvalidIfMatchVersion",
      status: 400,
      message: "The If-Match version is missing or not valid for the resource.",
    },
  );
  expectError(
    await copyFails({
      PrimaryDistributionId,
      CallerReference,
      Staging: true,
      IfMatch: primary.ETag,
    }),
    AwsPreconditionError,
    {
      code: "PreconditionFailed",
      status: 412,
      message:
        "The request failed because it didn't meet the preconditions in one or more request-header fields.",
    },
  );
  for (const Staging of [false, undefined]) {
    expectError(
      await copyFails({
        PrimaryDistributionId,
        CallerReference,
        IfMatch: changed.ETag,
        ...(Staging === undefined ? {} : { Staging }),
      }),
      AwsInvalidInputError,
      {
        code: "InvalidArgument",
        status: 400,
        message: "Your request must specify Staging as true.",
      },
    );
  }

  // The primary is disabled, and the copy is enabled.
  const copy = await patiently(() =>
    cloudfront.copyDistribution({
      PrimaryDistributionId,
      CallerReference,
      Staging: true,
      Enabled: true,
      IfMatch: changed.ETag,
    }),
  );
  create.track(copy.Distribution.Id);
  expect(copy.Distribution.Id).not.toBe(PrimaryDistributionId);
  expect(copy.Distribution.DomainName).not.toBe(
    changed.Distribution.DomainName,
  );
  expect(copy.Distribution.Status).toBe("InProgress");
  expect(copy.Location).toBe(
    `https://cloudfront.amazonaws.com/2020-05-31/distribution/${copy.Distribution.Id}`,
  );
  expect(copy.Distribution.DistributionConfig).toStrictEqual({
    ...changed.Distribution.DistributionConfig,
    CallerReference,
    Enabled: true,
    Staging: true,
    ContinuousDeploymentPolicyId: "",
  });
  const got = await patiently(() =>
    cloudfront.getDistributionConfig({ Id: copy.Distribution.Id }),
  );
  expect(got.ETag).toBe(copy.ETag);
  expect(got.DistributionConfig).toStrictEqual(
    copy.Distribution.DistributionConfig,
  );

  // A second staging copy of the same primary.
  const second = await patiently(() =>
    cloudfront.copyDistribution({
      PrimaryDistributionId,
      CallerReference: name("ref"),
      Staging: true,
      IfMatch: changed.ETag,
    }),
  );
  create.track(second.Distribution.Id);
  // Enabled isn't sent, and the copy has the primary's.
  expect(second.Distribution.DistributionConfig.Enabled).toBe(false);
  expect(second.Distribution.DistributionConfig.Staging).toBe(true);

  expectError(
    await copyFails({
      PrimaryDistributionId: copy.Distribution.Id,
      CallerReference: name("ref"),
      Staging: true,
      IfMatch: copy.ETag,
    }),
    AwsNotFoundError,
    noSuchDistribution,
  );
  expectError(
    await copyFails({
      PrimaryDistributionId: "E000000000000",
      CallerReference: name("ref"),
      Staging: true,
      IfMatch: copy.ETag,
    }),
    AwsNotFoundError,
    noSuchDistribution,
  );

  const isStaging = {
    code: "IllegalUpdate",
    status: 400,
    message: "The isStaging status cannot be changed.",
  };
  expectError(
    await refusal(() =>
      changeDistribution(copy.Distribution.Id, (c) => ({
        ...c,
        Staging: false,
      })),
    ),
    AwsPreconditionError,
    isStaging,
  );
  expectError(
    await refusal(() =>
      changeDistribution(PrimaryDistributionId, (c) => ({
        ...c,
        Staging: true,
      })),
    ),
    AwsPreconditionError,
    isStaging,
  );
});

test("CreateDistribution with Staging true makes a staging distribution, which CopyDistribution can't copy", async () => {
  const created = await patiently(() => create({ Staging: true }));
  expect(created.Distribution.DistributionConfig.Staging).toBe(true);
  const got = await patiently(() =>
    cloudfront.getDistributionConfig({ Id: created.Distribution.Id }),
  );
  expect(got.DistributionConfig.Staging).toBe(true);
  expectError(
    await copyFails({
      PrimaryDistributionId: created.Distribution.Id,
      CallerReference: name("ref"),
      Staging: true,
      IfMatch: got.ETag,
    }),
    AwsNotFoundError,
    noSuchDistribution,
  );
});
