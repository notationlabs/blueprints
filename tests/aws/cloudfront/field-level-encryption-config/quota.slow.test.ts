import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region } from "../helpers.ts";
import { cloudfront, configs, failure, profiles } from "./helpers.ts";

const profile = profiles();
const config = configs(profile);

// Fills the account's quota, so it needs the account's configs to its own use.
test(
  "an account can have 10 configs: the 11th CreateFieldLevelEncryptionConfig is refused with TooManyFieldLevelEncryptionConfigs",
  { skip: process.env.AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS !== "1" },
  async () => {
    const { Quota } = await new ServiceQuotas({
      credentials,
      region,
    }).getServiceQuota({ ServiceCode: "cloudfront", QuotaCode: "L-DE0FED64" });
    expect(Quota?.Value).toBe(10);
    const { FieldLevelEncryptionList } =
      await cloudfront.listFieldLevelEncryptionConfigs({});
    expect(FieldLevelEncryptionList.Quantity).toBe(0);
    for (let i = 0; i < 10; i++) await config();
    // `config` tracks the 11th config too, so cleanup deletes it if CloudFront
    // accepts it.
    expectError(await failure(config()), AwsQuotaExceededError, {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionConfigs",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field level encryption configs allowed.",
    });
  },
);
