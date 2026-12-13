import { expect, test } from "vitest";
import { AwsPreconditionError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { distributions } from "../distribution/helpers.ts";
import { minimalConfig } from "../distribution/helpers.ts";
import { cloudfront, configs, failure } from "./helpers.ts";

const create = configs();
const createDistribution = distributions();

test("DeleteRealtimeLogConfig of a configuration that a cache behavior uses is refused with RealtimeLogConfigInUse 400, and UpdateRealtimeLogConfig still changes it", async () => {
  const { Name, ARN } = (await create()).RealtimeLogConfig!;
  const base = minimalConfig();
  await createDistribution({
    DefaultCacheBehavior: {
      ...base.DefaultCacheBehavior,
      RealtimeLogConfigArn: ARN,
    },
  });
  const error = await failure(cloudfront.deleteRealtimeLogConfig({ Name }));
  expectError(error, AwsPreconditionError, {
    kind: "refused",
    code: "RealtimeLogConfigInUse",
    status: 400,
  });
  const updated = await cloudfront.updateRealtimeLogConfig({
    Name,
    SamplingRate: 50,
  });
  expect(updated.RealtimeLogConfig!.SamplingRate).toBe(50);
  await cloudfront.getRealtimeLogConfig({ Name });
});
