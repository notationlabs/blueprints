import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas gives the default limits for origin request policies and allows increases", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value] of [
    ["L-C3659C43", "Origin request policies per AWS account", 20],
    ["L-C646B44B", "Headers per origin request policy", 10],
    ["L-68CBA03E", "Cookies per origin request policy", 10],
    ["L-E47A582D", "Query strings per origin request policy", 10],
    [
      "L-8D662304",
      "Distributions associated with the same origin request policy",
      100,
    ],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Adjustable: true });
  }
});
