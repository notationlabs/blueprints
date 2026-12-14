import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("AWS Service Quotas reports the default distribution limits and which ones can increase", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  for (const [QuotaCode, QuotaName, Value, Adjustable] of [
    ["L-EBD1DF93", "Tags that can be added to a distribution", 50, false],
    ["L-24B04930", "Web distributions per AWS account", 500, true],
    ["L-5336F3E6", "Staging distributions per AWS account", 20, true],
    [
      "L-AAD4943E",
      "Alternate domain names (CNAMEs) per distribution",
      100,
      true,
    ],
    ["L-F432D044", "Cache behaviors per distribution", 75, true],
    ["L-B4048FB4", "Origins per distribution", 100, true],
    ["L-1B2BD627", "Origin groups per distribution", 10, true],
    [
      "L-7E654D79",
      "Distributions associated with the same origin access control",
      100,
      true,
    ],
    ["L-F5C19F1B", "Maximum number of associations per web ACL", 100, true],
    [
      "L-947322B3",
      "Distributions associated with the same VPC origin",
      50,
      false,
    ],
    [
      "L-0AB8CD5F",
      "Maximum number of multi-tenant distributions per AWS account",
      500,
      true,
    ],
    [
      "L-7EA57369",
      "Maximum number of parameters per multi-tenant distribution",
      5,
      true,
    ],
    [
      "L-4B3F61D0",
      "Maximum number of parameters in a field in a multi-tenant distribution",
      2,
      true,
    ],
  ] as const) {
    const { Quota } = await quotas.getAWSDefaultServiceQuota({
      ServiceCode: "cloudfront",
      QuotaCode,
    });
    expect(Quota).toMatchObject({ QuotaName, Value, Adjustable });
  }
});
