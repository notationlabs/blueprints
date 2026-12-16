import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { cloudfront, configs, failure, unthrottled } from "./helpers.ts";

const create = configs();

// Fills the account's quota, so every other CloudFront test that creates a
// configuration fails while it runs. Service Quotas doesn't list this quota,
// so the test needs an account with no configurations to its own use.
test(
  "CreateRealtimeLogConfig is refused with TooManyRealtimeLogConfigs 400 once the account has 150 configurations",
  {
    skip: process.env.AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS !== "1",
    timeout: 1_800_000,
  },
  async () => {
    const { RealtimeLogConfigs } = await cloudfront.listRealtimeLogConfigs({});
    expect(RealtimeLogConfigs!.Items ?? []).toEqual([]);
    // The configurations are made one at a time, so that other runs that share
    // the account's rate limits aren't throttled.
    for (let i = 0; i < 150; i++) await unthrottled(() => create());
    // `create` tracks this configuration too, so cleanup deletes it if an
    // account with a higher quota accepts it.
    expectError(await failure(() => create()), AwsQuotaExceededError, {
      kind: "quota",
      code: "TooManyRealtimeLogConfigs",
      status: 400,
    });
  },
);
