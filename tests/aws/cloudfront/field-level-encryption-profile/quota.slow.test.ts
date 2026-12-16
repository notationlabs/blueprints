import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region } from "../helpers.ts";
import { cloudfront, failure, profiles, publicKey } from "./helpers.ts";

const key = publicKey();
const profile = profiles(key);

// Fills the account's quota, so it needs the account's profiles to its own use.
test(
  "an account can have 10 profiles: the 11th CreateFieldLevelEncryptionProfile is refused with TooManyFieldLevelEncryptionProfiles",
  { skip: process.env.AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS !== "1" },
  async () => {
    const { Quota } = await new ServiceQuotas({
      credentials,
      region,
    }).getServiceQuota({ ServiceCode: "cloudfront", QuotaCode: "L-469B97CA" });
    expect(Quota?.Value).toBe(10);
    const { FieldLevelEncryptionProfileList } =
      await cloudfront.listFieldLevelEncryptionProfiles({});
    expect(FieldLevelEncryptionProfileList.Quantity).toBe(0);
    for (let i = 0; i < 10; i++) await profile();
    // `profile` tracks the 11th profile too, so cleanup deletes it if
    // CloudFront accepts it.
    expectError(await failure(profile()), AwsQuotaExceededError, {
      kind: "quota",
      code: "TooManyFieldLevelEncryptionProfiles",
      status: 400,
      message:
        "Processing your request will cause you to exceed the maximum number of field level encryption profiles allowed.",
    });
  },
);
