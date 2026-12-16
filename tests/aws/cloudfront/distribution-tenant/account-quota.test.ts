import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for distribution tenants", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const defaults = [
    {
      QuotaCode: "L-D2BD2B16",
      QuotaName: "Maximum number of distribution tenants per AWS account",
      Value: 1000000,
      Adjustable: true,
    },
    {
      QuotaCode: "L-6CCE0F1E",
      QuotaName: "Maximum number of aliases per distribution tenant",
      Value: 100,
      Adjustable: true,
    },
    {
      QuotaCode: "L-B41C610F",
      QuotaName: "Maximum number of parameters per distribution tenant",
      Value: 5,
      Adjustable: true,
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
