import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for VPC origins", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const defaults = [
    {
      QuotaCode: "L-A53701DE",
      QuotaName: "VPC origins per AWS account",
      Value: 25,
      Adjustable: true,
    },
    {
      QuotaCode: "L-947322B3",
      QuotaName: "Distributions associated with the same VPC origin",
      Value: 50,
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
