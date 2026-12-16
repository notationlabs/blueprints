import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for connection groups", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const defaults = [
    {
      QuotaCode: "L-4024A45A",
      QuotaName: "Maximum number of connection groups per AWS account",
      Value: 100,
      Adjustable: true,
    },
    {
      QuotaCode: "L-D71D2DAC",
      QuotaName: "Distribution tenants per connection group",
      Value: 1000000,
      Adjustable: false,
    },
  ];
  for (const expected of defaults) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode: expected.QuotaCode,
    });
    expect(Quota).toMatchObject(expected);
  }
});
