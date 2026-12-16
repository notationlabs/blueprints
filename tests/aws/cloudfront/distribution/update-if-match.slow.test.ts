import { expect, test } from "vitest";
import {
  AwsInvalidInputError,
  AwsPreconditionError,
} from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import {
  cloudfront,
  distributions,
  failure,
  retryThrottled,
  waitDeployed,
} from "./helpers.ts";

const create = distributions();

test(
  "UpdateDistribution accepts changes during deployment and advances the ETag even for an unchanged configuration",
  { timeout: 1_800_000 },
  async () => {
    const created = await create();
    const {
      Id,
      ARN,
      DomainName,
      DistributionConfig: config,
    } = created.Distribution;
    const update = (IfMatch: string | undefined, Enabled: boolean) =>
      retryThrottled(() =>
        cloudfront.updateDistribution({
          Id,
          IfMatch: IfMatch!,
          DistributionConfig: { ...config, Enabled },
        }),
      );
    for (const value of [undefined, "", "not-an-etag"]) {
      expectError(await failure(update(value, true)), AwsInvalidInputError, {
        code: "InvalidIfMatchVersion",
        status: 400,
        message:
          "The If-Match version is missing or not valid for the resource.",
      });
    }
    expect(created.Distribution.Status).toBe("InProgress");
    const on = await update(created.ETag, true);
    expect(on.ETag).not.toBe(created.ETag);
    expect(on.Distribution.Status).toBe("InProgress");
    expect(on.Distribution.LastModifiedTime.getTime()).toBeGreaterThan(
      created.Distribution.LastModifiedTime.getTime(),
    );
    const read = await cloudfront.getDistribution({ Id });
    expect(read.Distribution.DistributionConfig.Enabled).toBe(true);
    expect(read.ETag).toBe(on.ETag);
    expectError(
      await failure(update(created.ETag, false)),
      AwsPreconditionError,
      { code: "PreconditionFailed", status: 412 },
    );
    const off = await update(on.ETag, false);
    expect(off.ETag).not.toBe(on.ETag);
    expect(
      (await cloudfront.getDistributionConfig({ Id })).DistributionConfig
        .Enabled,
    ).toBe(false);
    const deployed = await waitDeployed(Id);
    expect(deployed.ETag).toBe(off.ETag);
    const noop = await update(off.ETag, false);
    expect(noop.ETag).not.toBe(off.ETag);
    expect(noop.Distribution.Status).toBe("Deployed");
    const after = await cloudfront.getDistribution({ Id });
    expect(after.ETag).toBe(noop.ETag);
    expect(after.Distribution.DistributionConfig).toEqual(config);
    for (const d of [on, off, noop, after])
      expect(d.Distribution).toMatchObject({ Id, ARN, DomainName });
  },
);
