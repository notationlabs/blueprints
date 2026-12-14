import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for Anycast static IP lists", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const defaults = [
    {
      QuotaCode: "L-6A19EDFD",
      QuotaName: "Anycast static IP lists per AWS account",
      Value: 0,
      Adjustable: true,
    },
    {
      QuotaCode: "L-8AB980CD",
      QuotaName:
        "Maximum number of connection groups per Anycast static IP list",
      Value: 5,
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
