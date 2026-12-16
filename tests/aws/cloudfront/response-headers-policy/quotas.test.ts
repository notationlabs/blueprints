import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas gives the default limits for response headers policies and allows increases", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value] of [
    ["L-CF0D4FC5", "Response headers policies", 20],
    [
      "L-F5EED448",
      "Distributions associated with the same response headers policy",
      100,
    ],
    ["L-8FE99263", "Custom headers per response headers policy", 10],
    ["L-584BB4D4", "Removing headers from a response headers policy", 10],
    [
      "L-E9944CCE",
      "Length of the content security policy value in a response headers policy",
      1783,
    ],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Adjustable: true });
  }
});
