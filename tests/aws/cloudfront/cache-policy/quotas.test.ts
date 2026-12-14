import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas gives the default limits for cache policies and allows increases", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value] of [
    ["L-7D134442", "Cache policies per AWS account", 20],
    ["L-4C99C1B4", "Headers per cache policy", 10],
    ["L-BEBABC60", "Cookies per cache policy", 10],
    ["L-50C9D326", "Query strings per cache policy", 10],
    ["L-D50EE3A2", "Distributions associated with the same cache policy", 100],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Adjustable: true });
  }
});
