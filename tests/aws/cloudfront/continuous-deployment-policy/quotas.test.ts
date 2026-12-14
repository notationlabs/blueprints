import { ServiceQuotas } from "@aws-sdk/client-service-quotas";
import { expect, test } from "vitest";
import { credentials, region } from "../helpers.ts";

test("The default quota of 20 continuous deployment policies per account can increase", async () => {
  const quotas = new ServiceQuotas({ credentials, region });
  const { Quota } = await quotas.getAWSDefaultServiceQuota({
    ServiceCode: "cloudfront",
    QuotaCode: "L-20E1C672",
  });
  expect(Quota).toMatchObject({
    QuotaName: "Continuous deployment policies per AWS account",
    Value: 20,
    Adjustable: true,
  });
});
