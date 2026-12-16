import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { AwsQuotaExceededError } from "../../../../blueprints/aws/cloudfront/index.ts";
import { expectError } from "../../../helpers.ts";
import { credentials, region } from "../helpers.ts";
import { cloudfront, failure, policies } from "./helpers.ts";

const create = policies();

test(
  "CreateResponseHeadersPolicy refuses the 21st custom policy with TooManyResponseHeadersPolicies 400",
  { skip: process.env.AWS_CLOUDFRONT_TEST_ACCOUNT_QUOTAS !== "1" },
  async () => {
    const { Quota } = await new ServiceQuotas({
      credentials,
      region,
    }).getServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode: "L-CF0D4FC5",
    });
    expect(Quota?.Value).toBe(20);
    const { ResponseHeadersPolicyList } =
      await cloudfront.listResponseHeadersPolicies({ Type: "custom" });
    expect(ResponseHeadersPolicyList?.Quantity).toBe(0);
    for (let i = 0; i < 20; i++) await create();
    expectError(await failure(create()), AwsQuotaExceededError, {
      kind: "quota",
      code: "TooManyResponseHeadersPolicies",
      status: 400,
    });
  },
);
