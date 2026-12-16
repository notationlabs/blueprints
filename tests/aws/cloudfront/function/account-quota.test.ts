import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default limits for CloudFront functions", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value, Unit, Adjustable] of [
    ["L-84F3B695", "CloudFront Functions per AWS account", 100, "None", true],
    [
      "L-435C8433",
      "CloudFront Functions: Maximum number of distributions associated with a single function",
      100,
      "None",
      true,
    ],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Unit, Adjustable });
  }
});
